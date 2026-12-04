// The target library: 100 widely used apps that support OAuth (drawn from Composio's
// managed-auth and bring-your-own-app toolkit lists). Six have curated guides; the
// rest are one click from a live, agent-generated guide.

export interface CatalogEntry {
  name: string;
  slug: string;
  website: string;
  category: string;
}

const raw: [string, string, string][] = [
  // name, website, category
  ["GitHub", "github.com", "Developer tools"],
  ["Slack", "slack.com", "Communication"],
  ["HubSpot", "hubspot.com", "CRM"],
  ["Salesforce", "salesforce.com", "CRM"],
  ["Gmail", "developers.google.com/gmail", "Email & productivity"],
  ["LinkedIn", "linkedin.com", "Social & marketing"],
  ["Google Calendar", "calendar.google.com", "Email & productivity"],
  ["Google Drive", "drive.google.com", "Files"],
  ["Google Sheets", "sheets.google.com", "Email & productivity"],
  ["Microsoft Outlook", "outlook.com", "Email & productivity"],
  ["Microsoft Teams", "teams.microsoft.com", "Communication"],
  ["OneDrive", "onedrive.live.com", "Files"],
  ["SharePoint", "sharepoint.com", "Files"],
  ["Notion", "notion.so", "Knowledge"],
  ["Confluence", "atlassian.com/software/confluence", "Knowledge"],
  ["Jira", "atlassian.com/software/jira", "Project management"],
  ["Linear", "linear.app", "Project management"],
  ["Asana", "asana.com", "Project management"],
  ["Trello", "trello.com", "Project management"],
  ["Monday.com", "monday.com", "Project management"],
  ["ClickUp", "clickup.com", "Project management"],
  ["Airtable", "airtable.com", "Databases"],
  ["Dropbox", "dropbox.com", "Files"],
  ["Box", "box.com", "Files"],
  ["Zoom", "zoom.us", "Communication"],
  ["Discord", "discord.com", "Communication"],
  ["Calendly", "calendly.com", "Scheduling"],
  ["Cal.com", "cal.com", "Scheduling"],
  ["Figma", "figma.com", "Design"],
  ["Canva", "canva.com", "Design"],
  ["Miro", "miro.com", "Design"],
  ["GitLab", "gitlab.com", "Developer tools"],
  ["Bitbucket", "bitbucket.org", "Developer tools"],
  ["Sentry", "sentry.io", "Developer tools"],
  ["PagerDuty", "pagerduty.com", "Developer tools"],
  ["Vercel", "vercel.com", "Developer tools"],
  ["Supabase", "supabase.com", "Developer tools"],
  ["Stripe", "stripe.com", "Payments"],
  ["Square", "squareup.com", "Payments"],
  ["PayPal", "paypal.com", "Payments"],
  ["QuickBooks", "quickbooks.intuit.com", "Accounting"],
  ["Xero", "xero.com", "Accounting"],
  ["FreshBooks", "freshbooks.com", "Accounting"],
  ["Zoho CRM", "zoho.com/crm", "CRM"],
  ["Pipedrive", "pipedrive.com", "CRM"],
  ["Attio", "attio.com", "CRM"],
  ["Microsoft Dynamics 365", "dynamics.microsoft.com", "CRM"],
  ["Intercom", "intercom.com", "Support"],
  ["Zendesk", "zendesk.com", "Support"],
  ["Freshdesk", "freshdesk.com", "Support"],
  ["Help Scout", "helpscout.com", "Support"],
  ["Front", "front.com", "Support"],
  ["Gorgias", "gorgias.com", "Support"],
  ["Mailchimp", "mailchimp.com", "Marketing"],
  ["Klaviyo", "klaviyo.com", "Marketing"],
  ["Constant Contact", "constantcontact.com", "Marketing"],
  ["Typeform", "typeform.com", "Forms"],
  ["SurveyMonkey", "surveymonkey.com", "Forms"],
  ["Google Forms", "forms.google.com", "Forms"],
  ["Shopify", "shopify.com", "E-commerce"],
  ["BigCommerce", "bigcommerce.com", "E-commerce"],
  ["Webflow", "webflow.com", "Websites"],
  ["Wix", "wix.com", "Websites"],
  ["WordPress.com", "wordpress.com", "Websites"],
  ["Squarespace", "squarespace.com", "Websites"],
  ["X (Twitter)", "x.com", "Social & marketing"],
  ["Facebook Pages", "developers.facebook.com", "Social & marketing"],
  ["Instagram", "instagram.com", "Social & marketing"],
  ["YouTube", "youtube.com", "Social & marketing"],
  ["TikTok", "tiktok.com", "Social & marketing"],
  ["Reddit", "reddit.com", "Social & marketing"],
  ["Pinterest", "pinterest.com", "Social & marketing"],
  ["Google Ads", "ads.google.com", "Advertising"],
  ["Meta Ads", "facebook.com/business/ads", "Advertising"],
  ["LinkedIn Ads", "business.linkedin.com/marketing-solutions/ads", "Advertising"],
  ["Microsoft Advertising", "ads.microsoft.com", "Advertising"],
  ["Google Analytics", "analytics.google.com", "Analytics"],
  ["Google Search Console", "search.google.com/search-console", "Analytics"],
  ["Spotify", "spotify.com", "Media"],
  ["Twitch", "twitch.tv", "Media"],
  ["DocuSign", "docusign.com", "Documents"],
  ["Dropbox Sign", "sign.dropbox.com", "Documents"],
  ["PandaDoc", "pandadoc.com", "Documents"],
  ["Gong", "gong.io", "Sales"],
  ["Outreach", "outreach.io", "Sales"],
  ["Apollo", "apollo.io", "Sales"],
  ["Greenhouse", "greenhouse.io", "HR & recruiting"],
  ["Lever", "lever.co", "HR & recruiting"],
  ["Workday", "workday.com", "HR & recruiting"],
  ["BambooHR", "bamboohr.com", "HR & recruiting"],
  ["Gusto", "gusto.com", "HR & recruiting"],
  ["Deel", "deel.com", "HR & recruiting"],
  ["ServiceNow", "servicenow.com", "IT"],
  ["Okta", "okta.com", "IT"],
  ["Smartsheet", "smartsheet.com", "Project management"],
  ["Todoist", "todoist.com", "Project management"],
  ["Evernote", "evernote.com", "Knowledge"],
  ["Coda", "coda.io", "Knowledge"],
  ["Snowflake", "snowflake.com", "Databases"],
  ["Datadog", "datadoghq.com", "Developer tools"],
];

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const CATALOG: CatalogEntry[] = raw.map(([name, website, category]) => ({
  name,
  slug: slugify(name),
  website: `https://${website}`,
  category,
}));
