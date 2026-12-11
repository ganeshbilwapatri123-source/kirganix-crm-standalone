# Password recovery configuration

## Default email templates (no custom SMTP required)

Send a fresh recovery email from Authentication → Users → Founder → Send
password recovery. Do not open the email link. Open the CRM `/reset-password`
page, right-click the email's Reset password link → Copy link address, and
paste it into the Recovery link field. Enter and confirm a new password.
The server extracts the one-use token only from the configured Supabase
project's HTTPS `/auth/v1/verify` recovery link and verifies it with Supabase.
Never paste a recovery link in chat or open it first (opening consumes it).

## Optional custom email template

The following is optional and requires custom SMTP if the dashboard restricts
template editing. It is not necessary for the default-email flow above.

In this project's Supabase Authentication → Emails → Reset Password template,
replace the default recovery link with this link (keep the template variable):

```html
<h2>Reset your Kirganix CRM password</h2>
<p>Click below to choose a new password. Ignore this message if you did not request it.</p>
<p><a href="https://crm.kirganixsolutions.com/reset-password#token_hash={{ .TokenHash }}">Reset password</a></p>
```

Save the template, then send a NEW password recovery email from Authentication
→ Users → the existing Founder user → Send password recovery. Old emails still
contain the old link and cannot use this flow. The link is a private, one-use
credential. Do not paste it in chat. Do not delete or recreate the Founder user.

The new page does not consume the link on GET (email scanners cannot reset the
password). On submission the server verifies a recovery-type token, checks active
CRM membership, updates the same provider user with a password and a new password
version, and signs out the recovery session. Existing account IDs and lead data
are preserved. The setup token cannot authorize a password reset.
