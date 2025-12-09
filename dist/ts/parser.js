(() => {
  // src/ts/parser.ts
  var NEW_LINES = /(?:\r\n|\r|\n)/;
  var DATE_REGEX = /(\d{1,4}[-/.\s]\s?\d{1,2}[-/.\s]\s?\d{1,4})/;
  var TIME_REGEX = /((?:\d{1,2}[-.:\s]\d{1,2}(?:[-.:\s]\d{1,2})?)|(?:\d{1,2}[-.:\s]\d{1,2}[-.:\s]?\d{0,2}(?:AM|PM|am|pm)))/;
  var AUTHOR_REGEX = /(.+?)[:,]/;
  var MESSAGE_REGEX = /^[\u200e|\u200f]?\[?/.source + DATE_REGEX.source + /[,.]?\s\D*?/.source + TIME_REGEX.source + /\s\]?[-:\s]?\s?/.source + AUTHOR_REGEX.source + /([^]*)$/m.source;
  var SYSTEM_REGEX = /^[\u200e|\u200f]?/.source + DATE_REGEX.source + /[,.]?\s\D*?/.source + TIME_REGEX.source + /\s[-:\s]?\s?([^]*)$/.source;
  function splitLines(raw) {
    console.log(MESSAGE_REGEX);
    const lines = raw.split(NEW_LINES);
    const messages = [];
    for (const line of lines) {
      const match = line.match(MESSAGE_REGEX);
      let _, date, time, author, content;
      if (!match) {
        const systemMatch = line.match(SYSTEM_REGEX);
        if (!systemMatch) {
          const message = messages.pop();
          message.content += "\n" + line;
          messages.push(message);
          continue;
        }
        [_, date, time, content] = systemMatch;
        author = ":WhatsApp:";
      } else {
        [_, date, time, author, content] = match;
      }
      const dateParts = date.split(/[-/.\s]/);
      messages.push({
        "date_0": parseInt(dateParts[0]),
        "date_1": parseInt(dateParts[1]),
        "date_2": parseInt(dateParts[2]),
        "time": time,
        "author": author,
        "content": content.trim()
      });
    }
    window.parseMessages(messages);
  }
  function determineFormat(dates) {
    const formats = [
      [0, 1, 2],
      [0, 2, 1],
      [1, 0, 2],
      [1, 2, 0],
      [2, 0, 1],
      [2, 1, 0]
    ];
    function isValid(day, month, year) {
      if (month < 1 || month > 12) return false;
      if (day < 1 || day > 31) return false;
      if (year < 0) return false;
      if (year < 100) return true;
      if (year >= 1e3) return true;
      return false;
    }
    const scores = formats.map(([d, m, y]) => {
      let score = 0;
      for (const date of dates) {
        const dd = date[`date_${d}`];
        const mm = date[`date_${m}`];
        const yy = date[`date_${y}`];
        if (isValid(dd, mm, yy)) score++;
      }
      return score;
    });
    const maxScore = Math.max(...scores);
    const bestIndex = scores.indexOf(maxScore);
    return formats[bestIndex];
  }
  function parseMessages(messages) {
    const [dayIndex, monthIndex, yearIndex] = determineFormat(
      new Set(
        messages.map(({ date_0, date_1, date_2 }) => ({ date_0, date_1, date_2 }))
      )
    );
    let data = {
      mpa: {},
      apa: {},
      mla: {},
      ppa: {},
      ica: {},
      wca: {},
      lpa: {},
      ahs: {},
      ads: {},
      hrs: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0, 11: 0, 12: 0, 13: 0, 14: 0, 15: 0, 16: 0, 17: 0, 18: 0, 19: 0, 20: 0, 21: 0, 22: 0, 23: 0 },
      dys: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
      mts: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0, 11: 0 },
      //@ts-ignore
      mmd: [null, 0],
      //@ts-ignore
      str: [null, 0],
      dpy: {},
      //@ts-ignore
      lce: [null, null, 0],
      fca: {},
      dtm: {},
      lur: {},
      rsa: {},
      tcp: {},
      twu: {},
      teu: {},
      wua: {},
      eua: {}
    };
    for (const message of messages) {
      const time = message.time.split(/[-.:\s]/);
      let year = message[`date_${yearIndex}`];
      window.analyzeMessage(message, new Date(
        year < 2e3 ? year + 2e3 : year,
        //@ts-ignore
        message[`date_${monthIndex}`] - 1,
        //@ts-ignore
        message[`date_${dayIndex}`],
        parseInt(time[0].trim()),
        parseInt(time[1].trim()),
        parseInt((time[2] || "0").trim())
      ), data);
    }
    window.finalizeAnalysis(data);
    console.log(data);
    const debug = document.getElementById("debug");
    debug.innerHTML = `
        Total messages: ${Object.values(data.mpa).reduce((a, b) => a + b, 0)}<br>
        Streak: ${data.str[1]} <br>
        <br>
        Could not parse: <br>
        ${data.deb.join("<br>")}
    `;
  }
  window.splitLines = (raw) => splitLines(raw);
  window.parseMessages = (messages) => parseMessages(messages);
})();
//# sourceMappingURL=parser.js.map
