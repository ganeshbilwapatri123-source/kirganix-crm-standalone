# Password recovery configuration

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
