function doPost(e) {
  const reply = (value) => ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
  try {
    const p = (e && e.parameter) || {};
    if (String(p.website || '').trim()) return reply({ok: false});
    const limits = {name: 100, email: 254, phone: 40, service: 100, message: 3000};
    const values = {};
    for (const key in limits) {
      values[key] = String(p[key] || '').trim();
      if (values[key].length > limits[key]) return reply({ok: false});
    }
    if (!values.name || !values.message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) return reply({ok: false});
    const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
    if (!id) throw new Error('Missing SHEET_ID');
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const book = SpreadsheetApp.openById(id);
      let sheet = book.getSheetByName('Enquiries');
      if (!sheet) {
        sheet = book.insertSheet('Enquiries');
        sheet.appendRow(['Received', 'Name', 'Email', 'Phone', 'Service', 'Message', 'Notification']);
      }
      const safe = (text) => /^[\s\u0000-\u001f]*[=+\-@]/.test(text) ? "'" + text : text;
      sheet.appendRow([new Date(), safe(values.name), safe(values.email), safe(values.phone), safe(values.service), safe(values.message), 'Pending']);
      const row = sheet.getLastRow();
      try {
        MailApp.sendEmail({
          to: 'scabhopal98@gmail.com', replyTo: values.email,
          subject: 'Website enquiry',
          body: Object.keys(values).map((key) => key + ': ' + values[key]).join('\n')
        });
        sheet.getRange(row, 7).setValue('Sent');
      } catch (error) {
        sheet.getRange(row, 7).setValue('Failed');
      }
      SpreadsheetApp.flush();
      return reply({ok: true});
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    return reply({ok: false});
  }
}
