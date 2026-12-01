namespace Mirhal.Services
{
    public static class EmailTemplates
    {
        public static string ConfirmationEmail(string callbackUrl)
        {
            return $@"
<!DOCTYPE html>
<html lang='en' dir='ltr'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>Verify Your Email | Mirhal</title>
</head>

<body style='margin:0; padding:0; background-color:#f5f6f8;
             font-family:Arial,Helvetica,sans-serif;'>

    <table role='presentation' width='100%' cellpadding='0'
           cellspacing='0' style='background-color:#f5f6f8;'>
        <tr>
            <td align='center' style='padding:48px 16px;'>

                <table role='presentation' width='100%' cellpadding='0'
                       cellspacing='0'
                       style='max-width:580px; background-color:#ffffff;
                              border:1px solid #e8eaed;'>

                    <!-- Brand -->
                    <tr>
                        <td align='center' style='padding:42px 24px 32px;'>

                            <div style='font-size:32px; font-weight:bold;
                                        letter-spacing:3px; color:#172b45;'>
                                MIRHAL
                            </div>

                            <div style='width:42px; height:2px;
                                        background-color:#bd9a62;
                                        margin:18px auto 0;'>
                            </div>

                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style='padding:12px 42px 44px; text-align:left;'>

                            <h1 style='font-size:23px; font-weight:bold;
                                       color:#172b45; margin:0 0 28px;
                                       line-height:1.5;'>
                                Verify Your Email Address
                            </h1>

                            <p style='font-size:15px; color:#333b46;
                                      line-height:2; margin:0 0 20px;'>
                                Hello,
                            </p>

                            <p style='font-size:15px; color:#454e5b;
                                      line-height:2; margin:0 0 20px;'>
                                Thank you for registering with Mirhal.
                                To complete your account setup, please
                                verify your email address by clicking
                                the button below.
                            </p>

                            <!-- Verification Button -->
                            <table role='presentation' cellpadding='0'
                                   cellspacing='0' align='center'
                                   style='margin:34px auto;'>
                                <tr>
                                    <td align='center'
                                        bgcolor='#172b45'>

                                        <a href='{System.Net.WebUtility.HtmlEncode(callbackUrl)}'
                                           style='display:inline-block;
                                                  padding:16px 48px;
                                                  font-family:Arial,Helvetica,sans-serif;
                                                  font-size:15px;
                                                  font-weight:bold;
                                                  color:#ffffff;
                                                  text-decoration:none;'>
                                            Verify Email Address
                                        </a>

                                    </td>
                                </tr>
                            </table>

                            <p style='font-size:13px; color:#7a8491;
                                      line-height:2; margin:0 0 26px;'>
                                If you did not create a Mirhal account,
                                no action is required. You may safely
                                disregard this email.
                            </p>

                            <div style='height:1px;
                                        background-color:#e9ebef;
                                        margin:30px 0;'>
                            </div>

                            <p style='font-size:14px; color:#454e5b;
                                      line-height:2; margin:0;'>
                                Kind regards,
                                <br>
                                <strong style='color:#172b45;'>
                                    The Mirhal Team
                                </strong>
                            </p>

                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td align='center'
                            style='background-color:#fafbfc;
                                   border-top:1px solid #e9ebef;
                                   padding:26px 20px;'>

                            <p style='font-size:12px; color:#89919c;
                                      line-height:1.9; margin:0;'>
                                MIRHAL
                                <br>
                                © {DateTime.UtcNow.Year} Mirhal.
                                All rights reserved.
                            </p>

                            <p style='font-size:11px; color:#a0a7b0;
                                      margin:12px 0 0;'>
                                This is an automated message.
                                Please do not reply.
                            </p>

                        </td>
                    </tr>

                </table>

            </td>
        </tr>
    </table>

</body>
</html>";
        }



        public static string CompanyApprovedEmail(string ownerName, string companyName)
        {
            ownerName = System.Net.WebUtility.HtmlEncode(ownerName);
            companyName = System.Net.WebUtility.HtmlEncode(companyName);

            return $@"
<!DOCTYPE html>
<html lang='en' dir='ltr'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>Company Application Approved | Mirhal</title>
</head>

<body style='margin:0; padding:0;
             background-color:#f5f6f8;
             font-family:Arial,Helvetica,sans-serif;'>

<table role='presentation' width='100%'
       cellpadding='0' cellspacing='0'
       style='background-color:#f5f6f8;'>

    <tr>
        <td align='center' style='padding:48px 16px;'>

            <table role='presentation' width='100%'
                   cellpadding='0' cellspacing='0'
                   style='max-width:580px;
                          background-color:#ffffff;
                          border:1px solid #e8eaed;'>

                <tr>
                    <td align='center'
                        style='padding:42px 24px 24px;'>

                        <div style='font-size:32px;
                                    font-weight:bold;
                                    letter-spacing:3px;
                                    color:#172b45;'>
                            MIRHAL
                        </div>

                        <div style='width:42px;
                                    height:2px;
                                    background-color:#bd9a62;
                                    margin:18px auto 24px;'>
                        </div>

                        <div style='font-size:30px;
                                    color:#28784c;
                                    background-color:#edf7f0;
                                    width:58px;
                                    height:58px;
                                    line-height:58px;
                                    border-radius:50%;'>
                            &#10003;
                        </div>

                    </td>
                </tr>

                <tr>
                    <td style='padding:12px 42px 44px;'>

                        <h1 style='font-size:23px;
                                   color:#172b45;
                                   line-height:1.5;
                                   margin:0 0 28px;'>
                            Company Application Approved
                        </h1>

                        <p style='font-size:15px;
                                  color:#454e5b;
                                  line-height:2;'>
                            Hello, {ownerName},
                        </p>

                        <p style='font-size:15px;
                                  color:#454e5b;
                                  line-height:2;'>
                            We are pleased to inform you that
                            your company application has been
                            reviewed and approved by the
                            Mirhal administration team.
                        </p>

                        <table role='presentation'
                               width='100%'
                               cellpadding='0'
                               cellspacing='0'
                               style='background-color:#f8f9fb;
                                      border:1px solid #e8eaed;
                                      margin:26px 0;'>

                            <tr>
                                <td style='padding:20px;'>

                                    <p style='font-size:11px;
                                              color:#7a8491;
                                              letter-spacing:1px;
                                              margin:0 0 8px;'>
                                        COMPANY NAME
                                    </p>

                                    <p style='font-size:16px;
                                              font-weight:bold;
                                              color:#172b45;
                                              margin:0 0 20px;'>
                                        {companyName}
                                    </p>

                                    <div style='height:1px;
                                                background:#e8eaed;
                                                margin-bottom:20px;'>
                                    </div>

                                    <p style='font-size:11px;
                                              color:#7a8491;
                                              letter-spacing:1px;
                                              margin:0 0 8px;'>
                                        APPLICATION STATUS
                                    </p>

                                    <p style='font-size:15px;
                                              font-weight:bold;
                                              color:#28784c;
                                              margin:0;'>
                                        Approved
                                    </p>

                                </td>
                            </tr>

                        </table>

                        <p style='font-size:15px;
                                  color:#454e5b;
                                  line-height:2;'>
                            You can now proceed with the next
                            steps of setting up your company
                            on Mirhal.
                        </p>

                        <div style='height:1px;
                                    background:#e9ebef;
                                    margin:30px 0;'>
                        </div>

                        <p style='font-size:14px;
                                  color:#454e5b;
                                  line-height:2;
                                  margin:0;'>
                            Kind regards,
                            <br>
                            <strong style='color:#172b45;'>
                                The Mirhal Team
                            </strong>
                        </p>

                    </td>
                </tr>

                <tr>
                    <td align='center'
                        style='background-color:#fafbfc;
                               border-top:1px solid #e9ebef;
                               padding:26px 20px;'>

                        <p style='font-size:12px;
                                  color:#89919c;
                                  line-height:1.9;
                                  margin:0;'>
                            MIRHAL
                            <br>
                            © {DateTime.UtcNow.Year} Mirhal.
                            All rights reserved.
                        </p>

                        <p style='font-size:11px;
                                  color:#a0a7b0;
                                  margin:12px 0 0;'>
                            This is an automated message.
                            Please do not reply.
                        </p>

                    </td>
                </tr>

            </table>

        </td>
    </tr>

</table>

</body>
</html>";
        }



        public static string CompanyRejectedEmail(string ownerName, string companyName, string reason)
        {
            ownerName = System.Net.WebUtility.HtmlEncode(ownerName);
            companyName = System.Net.WebUtility.HtmlEncode(companyName);
            reason = System.Net.WebUtility.HtmlEncode(reason);

            return $@"
<!DOCTYPE html>
<html lang='en' dir='ltr'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>Company Application Rejected | Mirhal</title>
</head>

<body style='margin:0; padding:0;
             background-color:#f5f6f8;
             font-family:Arial,Helvetica,sans-serif;'>

<table role='presentation' width='100%'
       cellpadding='0' cellspacing='0'
       style='background-color:#f5f6f8;'>

    <tr>
        <td align='center' style='padding:48px 16px;'>

            <table role='presentation' width='100%'
                   cellpadding='0' cellspacing='0'
                   style='max-width:580px;
                          background-color:#ffffff;
                          border:1px solid #e8eaed;'>

                <tr>
                    <td align='center'
                        style='padding:42px 24px 24px;'>

                        <div style='font-size:32px;
                                    font-weight:bold;
                                    letter-spacing:3px;
                                    color:#172b45;'>
                            MIRHAL
                        </div>

                        <div style='width:42px;
                                    height:2px;
                                    background-color:#bd9a62;
                                    margin:18px auto 24px;'>
                        </div>

                        <div style='font-size:30px;
                                    color:#b42318;
                                    background-color:#fef2f2;
                                    width:58px;
                                    height:58px;
                                    line-height:58px;
                                    border-radius:50%;'>
                            &#10005;
                        </div>

                    </td>
                </tr>

                <tr>
                    <td style='padding:12px 42px 44px;'>

                        <h1 style='font-size:23px;
                                   color:#172b45;
                                   line-height:1.5;
                                   margin:0 0 28px;'>
                            Company Application Rejected
                        </h1>

                        <p style='font-size:15px;
                                  color:#454e5b;
                                  line-height:2;'>
                            Hello, {ownerName},
                        </p>

                        <p style='font-size:15px;
                                  color:#454e5b;
                                  line-height:2;'>
                            Following a review of your company
                            application, we regret to inform you
                            that your application has not
                            been approved.
                        </p>

                        <table role='presentation'
                               width='100%'
                               cellpadding='0'
                               cellspacing='0'
                               style='background-color:#f8f9fb;
                                      border:1px solid #e8eaed;
                                      margin:26px 0;'>

                            <tr>
                                <td style='padding:20px;'>

                                    <p style='font-size:11px;
                                              color:#7a8491;
                                              letter-spacing:1px;
                                              margin:0 0 8px;'>
                                        COMPANY NAME
                                    </p>

                                    <p style='font-size:16px;
                                              font-weight:bold;
                                              color:#172b45;
                                              margin:0 0 20px;
                                              overflow-wrap:anywhere;'>
                                        {companyName}
                                    </p>

                                    <div style='height:1px;
                                                background:#e8eaed;
                                                margin-bottom:20px;'>
                                    </div>

                                    <p style='font-size:11px;
                                              color:#7a8491;
                                              letter-spacing:1px;
                                              margin:0 0 8px;'>
                                        APPLICATION STATUS
                                    </p>

                                    <p style='font-size:15px;
                                              font-weight:bold;
                                              color:#b42318;
                                              margin:0;'>
                                        Rejected
                                    </p>

                                </td>
                            </tr>

                        </table>

                        <table role='presentation'
                               width='100%'
                               cellpadding='0'
                               cellspacing='0'
                               style='background-color:#fff5f5;
                                      border:1px solid #f4dada;
                                      margin:26px 0;'>

                            <tr>
                                <td style='padding:20px;'>

                                    <p style='font-size:14px;
                                              font-weight:bold;
                                              color:#b42318;
                                              margin:0 0 12px;'>
                                        Reason for rejection
                                    </p>

                                    <p dir='auto'
                                       style='font-size:14px;
                                              color:#454e5b;
                                              line-height:1.8;
                                              white-space:pre-wrap;
                                              overflow-wrap:anywhere;
                                              margin:0;'>{reason}</p>

                                </td>
                            </tr>

                        </table>

                        <p style='font-size:15px;
                                  color:#454e5b;
                                  line-height:2;'>
                            Thank you for your interest
                            in joining Mirhal.
                        </p>

                        <div style='height:1px;
                                    background:#e9ebef;
                                    margin:30px 0;'>
                        </div>

                        <p style='font-size:14px;
                                  color:#454e5b;
                                  line-height:2;
                                  margin:0;'>
                            Kind regards,
                            <br>
                            <strong style='color:#172b45;'>
                                The Mirhal Team
                            </strong>
                        </p>

                    </td>
                </tr>

                <tr>
                    <td align='center'
                        style='background-color:#fafbfc;
                               border-top:1px solid #e9ebef;
                               padding:26px 20px;'>

                        <p style='font-size:12px;
                                  color:#89919c;
                                  line-height:1.9;
                                  margin:0;'>
                            MIRHAL
                            <br>
                            © {DateTime.UtcNow.Year} Mirhal.
                            All rights reserved.
                        </p>

                        <p style='font-size:11px;
                                  color:#a0a7b0;
                                  margin:12px 0 0;'>
                            This is an automated message.
                            Please do not reply.
                        </p>

                    </td>
                </tr>

            </table>

        </td>
    </tr>

</table>

</body>
</html>";
        }
    }
}
