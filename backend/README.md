# Activate website enquiries

GitHub Pages serves the form. With an empty `data-endpoint`, visitors open a draft addressed to **scabhopal98@gmail.com** and must send it themselves. Automatic storage and notifications require a Google account authorized to run the following deployment.

1. Sign in with the company Google account and create a **private** blank [spreadsheet](https://sheets.new). Copy the ID between `/d/` and `/edit` in its URL.
2. Create a [Google Apps Script project](https://script.google.com/home/start). Replace the editor's sample code with [Code.gs](Code.gs) and save. Under **Project Settings → Script properties**, add `SHEET_ID` with the spreadsheet ID as its value. The script creates the **Enquiries** tab.
3. Choose **Deploy → New deployment → Web app**. Set **Execute as** to **Me** and **Who has access** to **Anyone**. Review and authorize spreadsheet and mail access. If anonymous access is unavailable, leave the site in draft mode. See [Google's web app guide](https://developers.google.com/apps-script/guides/web).
4. Copy the deployed URL ending in `/exec` into the enquiry form's `data-endpoint` attribute in `contact.html`. Publish the site. Keep credentials and spreadsheet contents out of this repository. The web app URL is public.
5. In a signed-out browser, send one labelled test with dummy project details and an email you control. Verify the new row, notification in **scabhopal98@gmail.com**, and reply address. Check spam and Apps Script **Executions** if delivery fails. A browser timeout can occur after storage, so check the sheet before retrying.

Review access and delete old enquiries regularly. Monitor public submissions and [Google quotas](https://developers.google.com/apps-script/guides/services/quotas). To pause submissions, clear the endpoint, publish and archive the web app deployment. To update deployed code, edit the existing deployment and select a new version.

Run `node backend/tests.cjs` from the repository root for offline tests using simulated services.
