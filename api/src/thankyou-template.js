'use strict';

/* Automatic thank-you email. Table layout and inline styles only, so it renders
   the same in Outlook, Gmail and Apple Mail. Colours match www.jobaeralam.com. */

var SITE = 'https://www.jobaeralam.com';

function render(firstName, inquiryType, esc) {
  var f = esc(firstName), t = esc(inquiryType);
  var font = "font-family:'Segoe UI',Arial,Helvetica,sans-serif;";
  return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<meta name="color-scheme" content="light"><title>Thank you for contacting S M Jobaer Alam</title></head>'
    + '<body style="margin:0;padding:0;background:#F1F5F9;">'
    // hidden preview text shown in the inbox list
    + '<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#F1F5F9;">Thank you for your message. I have received it and will reply personally.</div>'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F1F5F9;"><tr><td align="center" style="padding:28px 12px;">'
    + '<table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;background:#FFFFFF;border-radius:12px;overflow:hidden;border:1px solid #E2E8F0;">'
    // header
    + '<tr><td style="background:#0284C7;background-image:linear-gradient(135deg,#0284C7,#2563EB);padding:22px 28px;">'
    + '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
    + '<td style="padding-right:14px;"><img src="' + SITE + '/apple-touch-icon.png" width="36" height="36" alt="JA" style="display:block;border:0;background:#FFFFFF;padding:4px;border-radius:10px;"></td>'
    + '<td style="' + font + 'color:#FFFFFF;"><div style="font-size:18px;font-weight:700;line-height:1.2;">S M Jobaer Alam</div>'
    + '<div style="font-size:12px;line-height:1.5;color:#E0F2FE;">Microsoft 365 &middot; Azure &middot; Security</div></td>'
    + '</tr></table></td></tr>'
    // body
    + '<tr><td style="' + font + 'padding:28px 28px 8px;color:#0F172A;font-size:15px;line-height:1.6;">'
    + '<p style="margin:0 0 12px;font-size:17px;font-weight:700;">Hello ' + f + ',</p>'
    + '<p style="margin:0 0 12px;">Thank you for your message about <b style="color:#0369A1;">' + t + '</b>. I have received it and will reply to you personally.</p>'
    + '<p style="margin:0 0 20px;">You can reply to this email to add more details.</p>'
    + '<p style="margin:0 0 22px;">Best regards,<br><b>S M Jobaer Alam</b></p>'
    + '</td></tr>'
    // button
    + '<tr><td style="padding:0 28px 28px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
    + '<td style="border-radius:8px;background:#2563EB;"><a href="' + SITE + '" style="' + font + 'display:inline-block;padding:11px 22px;font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:8px;">Visit my portfolio</a></td>'
    + '<td style="padding-left:14px;' + font + 'font-size:14px;"><a href="https://www.linkedin.com/in/smjobaeralam" style="color:#0369A1;text-decoration:none;font-weight:600;">LinkedIn</a></td>'
    + '</tr></table></td></tr>'
    // footer
    + '<tr><td style="' + font + 'background:#F8FAFC;border-top:1px solid #E2E8F0;padding:14px 28px;font-size:12px;line-height:1.5;color:#64748B;">'
    + 'This is an automatic confirmation. Your details are used only to respond to your enquiry.</td></tr>'
    + '</table></td></tr></table></body></html>';
}

module.exports = { render: render };
