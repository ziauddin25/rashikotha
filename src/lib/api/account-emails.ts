import type { AppLocale } from "@/src/lib/i18n-format";
import {
  escapeHtml,
  localizedAccountUrl,
  sendTransactionalEmail,
} from "@/src/lib/email";

type AccountEmailKind =
  | "email_verification"
  | "password_reset"
  | "email_change";

type EmailCopy = {
  subject: string;
  heading: string;
  body: string;
  action: string;
  expiry: string;
  ignore: string;
};

const copy: Record<AppLocale, Record<AccountEmailKind, EmailCopy>> = {
  bn: {
    email_verification: {
      subject: "আপনার রাশিকথা অ্যাকাউন্টের ইমেইল যাচাই করুন",
      heading: "আপনার ইমেইল যাচাই করুন",
      body: "রাশিকথা অ্যাকাউন্ট তৈরি করার জন্য ধন্যবাদ। আপনার ইমেইল ঠিকানা যাচাই করতে নিচের বোতামে ক্লিক করুন।",
      action: "ইমেইল যাচাই করুন",
      expiry: "এই লিংকটি ২৪ ঘণ্টা পর্যন্ত বৈধ।",
      ignore:
        "আপনি যদি এই অ্যাকাউন্ট তৈরি না করে থাকেন, এই ইমেইলটি উপেক্ষা করুন।",
    },
    password_reset: {
      subject: "আপনার রাশিকথা পাসওয়ার্ড রিসেট করুন",
      heading: "পাসওয়ার্ড রিসেট করুন",
      body: "আপনার অ্যাকাউন্টের জন্য পাসওয়ার্ড রিসেট করার অনুরোধ পাওয়া গেছে। নতুন পাসওয়ার্ড সেট করতে নিচের বোতামে ক্লিক করুন।",
      action: "পাসওয়ার্ড রিসেট করুন",
      expiry: "এই লিংকটি ১ ঘণ্টা পর্যন্ত বৈধ।",
      ignore:
        "আপনি যদি পাসওয়ার্ড রিসেটের অনুরোধ না করে থাকেন, এই ইমেইলটি উপেক্ষা করুন।",
    },
    email_change: {
      subject: "আপনার রাশিকথা ইমেইল পরিবর্তন নিশ্চিত করুন",
      heading: "নতুন ইমেইল যাচাই করুন",
      body: "আপনার রাশিকথা অ্যাকাউন্টের ইমেইল ঠিকানা পরিবর্তনের অনুরোধ পাওয়া গেছে। এই পরিবর্তন নিশ্চিত করতে নিচের বোতামে ক্লিক করুন।",
      action: "ইমেইল পরিবর্তন নিশ্চিত করুন",
      expiry: "এই লিংকটি ২৪ ঘণ্টা পর্যন্ত বৈধ।",
      ignore:
        "আপনি যদি এই পরিবর্তনের অনুরোধ না করে থাকেন, এই ইমেইলটি উপেক্ষা করুন এবং আপনার পাসওয়ার্ড পরিবর্তন করুন।",
    },
  },
  en: {
    email_verification: {
      subject: "Verify your Rashikotha account email",
      heading: "Verify your email",
      body: "Thanks for creating a Rashikotha account. Click the button below to verify your email address.",
      action: "Verify email",
      expiry: "This link is valid for 24 hours.",
      ignore: "If you did not create this account, you can ignore this email.",
    },
    password_reset: {
      subject: "Reset your Rashikotha password",
      heading: "Reset your password",
      body: "We received a request to reset the password for your account. Click the button below to choose a new password.",
      action: "Reset password",
      expiry: "This link is valid for 1 hour.",
      ignore:
        "If you did not request a password reset, you can ignore this email.",
    },
    email_change: {
      subject: "Confirm your Rashikotha email change",
      heading: "Verify your new email",
      body: "We received a request to change the email address on your Rashikotha account. Click the button below to confirm the change.",
      action: "Confirm email change",
      expiry: "This link is valid for 24 hours.",
      ignore:
        "If you did not request this change, ignore this email and change your password.",
    },
  },
  hi: {
    email_verification: {
      subject: "अपना Rashikotha खाता ईमेल सत्यापित करें",
      heading: "अपना ईमेल सत्यापित करें",
      body: "Rashikotha खाता बनाने के लिए धन्यवाद। अपना ईमेल पता सत्यापित करने के लिए नीचे दिए गए बटन पर क्लिक करें।",
      action: "ईमेल सत्यापित करें",
      expiry: "यह लिंक 24 घंटे के लिए मान्य है।",
      ignore: "यदि आपने यह खाता नहीं बनाया है, तो इस ईमेल को अनदेखा करें।",
    },
    password_reset: {
      subject: "अपना Rashikotha पासवर्ड रीसेट करें",
      heading: "पासवर्ड रीसेट करें",
      body: "आपके खाते के लिए पासवर्ड रीसेट का अनुरोध प्राप्त हुआ है। नया पासवर्ड सेट करने के लिए नीचे दिए गए बटन पर क्लिक करें।",
      action: "पासवर्ड रीसेट करें",
      expiry: "यह लिंक 1 घंटे के लिए मान्य है।",
      ignore:
        "यदि आपने पासवर्ड रीसेट का अनुरोध नहीं किया है, तो इस ईमेल को अनदेखा करें।",
    },
    email_change: {
      subject: "अपना Rashikotha ईमेल बदलाव सत्यापित करें",
      heading: "नया ईमेल सत्यापित करें",
      body: "आपके Rashikotha खाता ईमेल पते को बदलने का अनुरोध प्राप्त हुआ है। इस बदलाव को सत्यापित करने के लिए नीचे दिए गए बटन पर क्लिक करें।",
      action: "ईमेल बदलाव सत्यापित करें",
      expiry: "यह लिंक 24 घंटे के लिए मान्य है।",
      ignore:
        "यदि आपने यह बदलाव नहीं मांगा है, तो इस ईमेल को अनदेखा करें और अपना पासवर्ड बदलें।",
    },
  },
};

export async function sendAccountEmail(
  kind: AccountEmailKind,
  to: string,
  token: string,
  locale: AppLocale,
): Promise<boolean> {
  const message = copy[locale][kind];
  const path =
    kind === "password_reset"
      ? "/account/reset-password"
      : "/account/verify-email";
  const url = localizedAccountUrl(locale, path, token);
  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f6f2e7;font-family:Arial,sans-serif;color:#191919">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px">
      <h1 style="margin:0 0 16px;font-size:24px">${escapeHtml(message.heading)}</h1>
      <p style="margin:0 0 20px;font-size:16px;line-height:1.6">${escapeHtml(message.body)}</p>
      <p style="margin:0 0 20px">
        <a href="${escapeHtml(url)}" style="display:inline-block;background:#010736;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:bold">${escapeHtml(message.action)}</a>
      </p>
      <p style="margin:0 0 8px;font-size:14px;line-height:1.5;color:#555555">${escapeHtml(message.expiry)}</p>
      <p style="margin:0;font-size:14px;line-height:1.5;color:#555555">${escapeHtml(message.ignore)}</p>
      <p style="margin:24px 0 0;font-size:14px;color:#777777">Rashikotha</p>
    </div>
  </body>
</html>`;
  const text = `${message.heading}\n\n${message.body}\n\n${message.action}: ${url}\n\n${message.expiry}\n${message.ignore}\n\nRashikotha`;

  const sent = await sendTransactionalEmail({
    to,
    subject: message.subject,
    html,
    text,
  });
  if (!sent && process.env.NODE_ENV !== "production") {
    console.info(`[account-email:${kind}] ${url}`);
  }
  return sent;
}
