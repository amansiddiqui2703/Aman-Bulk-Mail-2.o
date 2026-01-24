
/**
 * Automindz - High Performance Cloud Relay
 * Version: 2.2.0 - Threading Support
 */

const PROPERTIES = PropertiesService.getScriptProperties();

/**
 * Handles Incoming Dispatches (Sending Emails)
 */
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const { to, subject, body, from_name, cc, bcc, threadId, campaignType } = data;
    
    // 1. Prepare tracking pixel
    const trackingUrl = ScriptApp.getService().getUrl() + "?type=open&id=" + encodeURIComponent(to);
    const htmlBody = body + '<br/><img src="' + trackingUrl + '" width="1" height="1" style="display:none !important;" />';
    
    // 2. Prepare options
    const options = {
      name: from_name || "Outreach Team",
      htmlBody: htmlBody
    };
    
    if (cc) options.cc = cc;
    if (bcc) options.bcc = bcc;
    
    let resultThreadId = "";

    // 3. Threaded Follow-up Logic
    if (campaignType === 'reply' && threadId) {
      try {
        const thread = GmailApp.getThreadById(threadId);
        // Reply to the thread. This keeps it in the same conversation.
        const message = thread.reply(htmlBody, options);
        resultThreadId = thread.getId();
      } catch (replyErr) {
        // Fallback to new email if thread not found
        const msg = GmailApp.sendEmail(to, subject, "", options);
        resultThreadId = GmailApp.getMessageById(msg.getId()).getThread().getId();
      }
    } else {
      // New approach / new thread
      const msg = GmailApp.sendEmail(to, subject, "", options);
      const threads = GmailApp.search('to:' + to + ' subject:"' + subject + '"', 0, 1);
      if (threads.length > 0) resultThreadId = threads[0].getId();
    }
    
    return ContentService.createTextOutput(JSON.stringify({ 
      status: 'success', 
      msg: 'Dispatched via Cloud Node',
      threadId: resultThreadId,
      ts: new Date().getTime() 
    })).setMimeType(ContentService.MimeType.JSON);
    
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ 
      status: 'error', 
      msg: err.message 
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handles Tracking Pixels and Data Sync
 */
function doGet(e) {
  const type = e.parameter.type;
  
  if (type === 'open') {
    const email = e.parameter.id;
    const ts = new Date().getTime();
    let stats = PROPERTIES.getProperty('stats');
    stats = stats ? JSON.parse(stats) : {};
    if (!stats[email]) stats[email] = [];
    stats[email].push({ ts: ts, ua: e.parameter.ua || 'unknown' });
    PROPERTIES.setProperty('stats', JSON.stringify(stats));
    
    // Return transparent 1x1 GIF
    const pixel = Utilities.base64Decode("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7");
    return ContentService.createTextOutput("")
      .setMimeType(ContentService.MimeType.TEXT)
      .append(Utilities.newBlob(pixel, "image/gif").getDataAsString());
  }
  
  if (type === 'sync') {
    const stats = PROPERTIES.getProperty('stats') || "{}";
    return ContentService.createTextOutput(stats).setMimeType(ContentService.MimeType.JSON);
  }

  return ContentService.createTextOutput("Automindz Relay Node Active").setMimeType(ContentService.MimeType.TEXT);
}
