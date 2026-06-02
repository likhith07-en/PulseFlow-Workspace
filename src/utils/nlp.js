/* ==========================================================================
   PULSEFLOW CLIENT-SIDE NATURAL LANGUAGE PROCESSING (NLP) ENGINE
   ========================================================================== */

/**
 * Parses conversational English inputs to extract task meta-properties:
 * Due dates, times, priorities, hashtags, and task name texts.
 *
 * Examples:
 * "remind me to write proposal #Work !critical tomorrow at 4pm"
 * -> text: "Write proposal"
 * -> dueDate: [tomorrow's date YYYY-MM-DD]
 * -> dueTime: "16:00"
 * -> priority: "critical"
 * -> project: "Work"
 */
export function parseNaturalLanguageTask(input) {
  if (!input || !input.trim()) return null;

  let raw = input.trim();
  let text = raw;

  // Defaults
  let priority = "medium";
  let project = "General";
  let dueDate = new Date().toISOString().split("T")[0]; // default: today
  let dueTime = "12:00";
  let isCommand = false;

  // 1. Detect command prefixes
  const commandPrefixes = [
    /^(remind me to|schedule|add task|add|create task|create)\b/i
  ];
  for (const regex of commandPrefixes) {
    if (regex.test(text)) {
      text = text.replace(regex, "");
    }
  }

  // 2. Extract priority tags (!critical, !high, !medium, !low or word equivalents)
  const priorityPatterns = {
    critical: /\b(!critical|critical priority|critical)\b/i,
    high: /\b(!high|high priority|high)\b/i,
    medium: /\b(!medium|medium priority|medium)\b/i,
    low: /\b(!low|low priority|low)\b/i
  };

  for (const [key, regex] of Object.entries(priorityPatterns)) {
    if (regex.test(text)) {
      priority = key;
      text = text.replace(regex, "");
      break;
    }
  }

  // 3. Extract project tags (#Work, #Personal, etc.)
  const projectRegex = /#([a-zA-Z0-9_-]+)/g;
  const projectMatches = [...text.matchAll(projectRegex)];
  if (projectMatches.length > 0) {
    project = projectMatches[0][1]; // take first project tag
    // Capitalize project tag nicely (e.g. #work -> Work)
    project = project.charAt(0).toUpperCase() + project.slice(1);
    text = text.replace(projectRegex, "");
  }

  // 4. Extract Times (e.g. at 3pm, at 3:30 pm, by 5:00 PM, at 14:30)
  const timeRegex = /\b(?:at|by)\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i;
  const timeMatch = text.match(timeRegex);
  if (timeMatch) {
    let hours = parseInt(timeMatch[1], 10);
    const minutes = timeMatch[2] ? timeMatch[2] : "00";
    const ampm = timeMatch[3] ? timeMatch[3].toLowerCase() : null;

    if (ampm === "pm" && hours < 12) {
      hours += 12;
    } else if (ampm === "am" && hours === 12) {
      hours = 0;
    }

    const paddedHours = String(hours).padStart(2, "0");
    dueTime = `${paddedHours}:${minutes}`;
    text = text.replace(timeRegex, "");
  }

  // 5. Extract Dates (e.g. today, tomorrow, next monday, on friday)
  const today = new Date();
  let parsedDate = new Date(today);

  const datePatterns = [
    { regex: /\b(today)\b/i, days: 0 },
    { regex: /\b(tomorrow)\b/i, days: 1 },
    { regex: /\b(day after tomorrow)\b/i, days: 2 }
  ];

  let dateFound = false;

  for (const pattern of datePatterns) {
    if (pattern.regex.test(text)) {
      parsedDate.setDate(today.getDate() + pattern.days);
      text = text.replace(pattern.regex, "");
      dateFound = true;
      break;
    }
  }

  // Weekday offsets (e.g., on monday, by Friday, next Tuesday)
  if (!dateFound) {
    const daysOfWeek = {
      sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6
    };
    
    const weekdayRegex = /\b(?:on|by|next)?\s*(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i;
    const weekdayMatch = text.match(weekdayRegex);
    
    if (weekdayMatch) {
      const targetDay = daysOfWeek[weekdayMatch[1].toLowerCase()];
      const currentDay = today.getDay();
      let diff = targetDay - currentDay;
      
      // If the day has already passed or is today, assume next week
      if (diff <= 0) {
        diff += 7;
      }
      
      // Handle "next [day]" keyword explicitly
      if (/\bnext\s+\w+\b/i.test(weekdayMatch[0])) {
        if (targetDay <= currentDay) {
          // already handled by diff += 7 above
        } else {
          diff += 7;
        }
      }

      parsedDate.setDate(today.getDate() + diff);
      text = text.replace(weekdayRegex, "");
      dateFound = true;
    }
  }

  // Fallback check for absolute date notation "on Jun 15" or "June 15th"
  if (!dateFound) {
    const months = {
      jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
      january: 0, february: 1, march: 2, april: 3, june: 5, july: 6, august: 7, september: 8, october: 9, november: 10, december: 11
    };

    const absDateRegex = /\b(?:on\s+)?(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec)\s+(\d{1,2})(?:st|nd|rd|th)?\b/i;
    const absDateMatch = text.match(absDateRegex);

    if (absDateMatch) {
      const monthIdx = months[absDateMatch[1].toLowerCase()];
      const dayNum = parseInt(absDateMatch[2], 10);
      
      parsedDate.setMonth(monthIdx);
      parsedDate.setDate(dayNum);
      
      // If parsed date has passed in current calendar year, schedule in next year
      if (parsedDate < today) {
        parsedDate.setFullYear(today.getFullYear() + 1);
      }
      
      text = text.replace(absDateRegex, "");
      dateFound = true;
    }
  }

  dueDate = parsedDate.toISOString().split("T")[0];

  // 6. Final cleanup: strip excess punctuation, double-whitespaces and capitalize first letter
  text = text
    .replace(/\s+/g, " ")
    .replace(/^[,\s.-]+|[,\s.-]+$/g, "")
    .trim();

  // If text was fully reduced to empty, fallback to original input
  if (!text) {
    text = raw;
  }

  // Capitalize first letter
  text = text.charAt(0).toUpperCase() + text.slice(1);

  return {
    text,
    priority,
    project,
    dueDate,
    dueTime,
    isCommand
  };
}
