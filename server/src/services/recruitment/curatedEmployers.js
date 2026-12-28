import { listAllCompaniesRaw, upsertCompany } from './recruitmentDb.service.js';
import { getConfirmedAtsBoards } from './directApply.service.js';
import { makeCompanyId } from './security.js';

/**
 * 105+ Verified Official Employer Career Websites & Known ATS Identifiers.
 * Used as the initial verified employer seed so SkillVerse AI can collect jobs
 * directly from official career pages & ATS boards.
 */
export const CURATED_VERIFIED_EMPLOYERS = [
  // ── Indian IT Services & Consulting ─────────────────────────────────────────
  { name: 'Tata Consultancy Services', domain: 'tcs.com', officialWebsite: 'https://www.tcs.com', careersUrl: 'https://www.tcs.com/careers', country: 'India', industry: 'IT Services' },
  { name: 'Infosys', domain: 'infosys.com', officialWebsite: 'https://www.infosys.com', careersUrl: 'https://www.infosys.com/careers/', country: 'India', industry: 'IT Services' },
  { name: 'Wipro', domain: 'wipro.com', officialWebsite: 'https://www.wipro.com', careersUrl: 'https://careers.wipro.com/', country: 'India', industry: 'IT Services' },
  { name: 'Accenture', domain: 'accenture.com', officialWebsite: 'https://www.accenture.com', careersUrl: 'https://www.accenture.com/in-en/careers', country: 'Global / India', industry: 'Consulting & IT' },
  { name: 'Cognizant', domain: 'cognizant.com', officialWebsite: 'https://www.cognizant.com', careersUrl: 'https://careers.cognizant.com/global-en/', country: 'Global / India', industry: 'IT Services' },
  { name: 'Capgemini', domain: 'capgemini.com', officialWebsite: 'https://www.capgemini.com', careersUrl: 'https://www.capgemini.com/in-en/careers/', country: 'Global / India', industry: 'Consulting & IT' },
  { name: 'HCLTech', domain: 'hcltech.com', officialWebsite: 'https://www.hcltech.com', careersUrl: 'https://www.hcltech.com/careers', country: 'India', industry: 'IT Services' },
  { name: 'Tech Mahindra', domain: 'techmahindra.com', officialWebsite: 'https://www.techmahindra.com', careersUrl: 'https://careers.techmahindra.com/', country: 'India', industry: 'IT Services' },
  { name: 'LTIMindtree', domain: 'ltimindtree.com', officialWebsite: 'https://www.ltimindtree.com', careersUrl: 'https://www.ltimindtree.com/careers/', country: 'India', industry: 'IT Services' },
  { name: 'Mphasis', domain: 'mphasis.com', officialWebsite: 'https://www.mphasis.com', careersUrl: 'https://www.mphasis.com/home/careers.html', country: 'India', industry: 'IT Services' },
  { name: 'Persistent Systems', domain: 'persistent.com', officialWebsite: 'https://www.persistent.com', careersUrl: 'https://www.persistent.com/careers/', country: 'India', industry: 'IT Services' },
  { name: 'Hexaware Technologies', domain: 'hexaware.com', officialWebsite: 'https://hexaware.com', careersUrl: 'https://jobs.hexaware.com/', country: 'India', industry: 'IT Services' },
  { name: 'Coforge', domain: 'coforge.com', officialWebsite: 'https://www.coforge.com', careersUrl: 'https://www.coforge.com/careers', country: 'India', industry: 'IT Services' },
  { name: 'Birlasoft', domain: 'birlasoft.com', officialWebsite: 'https://www.birlasoft.com', careersUrl: 'https://www.birlasoft.com/careers', country: 'India', industry: 'IT Services' },
  { name: 'Virtusa', domain: 'virtusa.com', officialWebsite: 'https://www.virtusa.com', careersUrl: 'https://www.virtusa.com/careers', country: 'Global / India', industry: 'IT Services' },

  // ── Global Tech & Cloud Giants ──────────────────────────────────────────────
  { name: 'IBM', domain: 'ibm.com', officialWebsite: 'https://www.ibm.com', careersUrl: 'https://www.ibm.com/careers', country: 'Global / India', industry: 'Enterprise Tech' },
  { name: 'Google', domain: 'google.com', officialWebsite: 'https://about.google', careersUrl: 'https://www.google.com/about/careers/applications/', country: 'Global / India', industry: 'Software & Cloud' },
  { name: 'Microsoft', domain: 'microsoft.com', officialWebsite: 'https://www.microsoft.com', careersUrl: 'https://careers.microsoft.com/', country: 'Global / India', industry: 'Software & Cloud' },
  { name: 'Amazon', domain: 'amazon.com', officialWebsite: 'https://www.amazon.com', careersUrl: 'https://www.amazon.jobs/', country: 'Global / India', industry: 'E-Commerce & Cloud' },
  { name: 'Apple', domain: 'apple.com', officialWebsite: 'https://www.apple.com', careersUrl: 'https://jobs.apple.com/', country: 'Global / India', industry: 'Consumer Hardware & Software' },
  { name: 'Meta', domain: 'meta.com', officialWebsite: 'https://about.meta.com', careersUrl: 'https://www.metacareers.com/', country: 'Global / India', industry: 'Social & AI' },
  { name: 'Adobe', domain: 'adobe.com', officialWebsite: 'https://www.adobe.com', careersUrl: 'https://careers.adobe.com/', country: 'Global / India', industry: 'Creative & Cloud Software' },
  { name: 'Oracle', domain: 'oracle.com', officialWebsite: 'https://www.oracle.com', careersUrl: 'https://www.oracle.com/careers/', country: 'Global / India', industry: 'Enterprise Cloud & DB' },
  { name: 'Salesforce', domain: 'salesforce.com', officialWebsite: 'https://www.salesforce.com', careersUrl: 'https://careers.salesforce.com/', country: 'Global / India', industry: 'CRM & Cloud', atsProvider: 'workday', atsIdentifier: 'salesforce|wd12|External_Career_Site' },
  { name: 'SAP', domain: 'sap.com', officialWebsite: 'https://www.sap.com', careersUrl: 'https://jobs.sap.com/', country: 'Global / India', industry: 'Enterprise Software' },
  { name: 'NVIDIA', domain: 'nvidia.com', officialWebsite: 'https://www.nvidia.com', careersUrl: 'https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite', country: 'Global / India', industry: 'AI & Semiconductors', atsProvider: 'workday', atsIdentifier: 'nvidia|wd5|NVIDIAExternalCareerSite' },
  { name: 'Intel', domain: 'intel.com', officialWebsite: 'https://www.intel.com', careersUrl: 'https://jobs.intel.com/', country: 'Global / India', industry: 'Semiconductors' },
  { name: 'AMD', domain: 'amd.com', officialWebsite: 'https://www.amd.com', careersUrl: 'https://careers.amd.com/', country: 'Global / India', industry: 'Semiconductors' },
  { name: 'Qualcomm', domain: 'qualcomm.com', officialWebsite: 'https://www.qualcomm.com', careersUrl: 'https://careers.qualcomm.com/', country: 'Global / India', industry: 'Semiconductors' },
  { name: 'Cisco', domain: 'cisco.com', officialWebsite: 'https://www.cisco.com', careersUrl: 'https://jobs.cisco.com/', country: 'Global / India', industry: 'Networking & Security' },

  // ── Developer Tools, Cloud & SaaS (Many on Public ATS) ──────────────────────
  { name: 'Atlassian', domain: 'atlassian.com', officialWebsite: 'https://www.atlassian.com', careersUrl: 'https://www.atlassian.com/company/careers', country: 'Global / India', industry: 'Developer Tools' },
  { name: 'ServiceNow', domain: 'servicenow.com', officialWebsite: 'https://www.servicenow.com', careersUrl: 'https://careers.servicenow.com/', country: 'Global / India', industry: 'Enterprise Cloud' },
  { name: 'GitHub', domain: 'github.com', officialWebsite: 'https://github.com', careersUrl: 'https://www.github.careers/', country: 'Global', industry: 'Developer Tools' },
  { name: 'GitLab', domain: 'gitlab.com', officialWebsite: 'https://about.gitlab.com', careersUrl: 'https://boards.greenhouse.io/gitlab', country: 'Remote', industry: 'DevSecOps', atsProvider: 'greenhouse', atsIdentifier: 'gitlab' },
  { name: 'Cloudflare', domain: 'cloudflare.com', officialWebsite: 'https://www.cloudflare.com', careersUrl: 'https://boards.greenhouse.io/cloudflare', country: 'Global', industry: 'Cloud & Security', atsProvider: 'greenhouse', atsIdentifier: 'cloudflare' },
  { name: 'MongoDB', domain: 'mongodb.com', officialWebsite: 'https://www.mongodb.com', careersUrl: 'https://boards.greenhouse.io/mongodb', country: 'Global / India', industry: 'Database', atsProvider: 'greenhouse', atsIdentifier: 'mongodb' },
  { name: 'Snowflake', domain: 'snowflake.com', officialWebsite: 'https://www.snowflake.com', careersUrl: 'https://careers.snowflake.com/', country: 'Global / India', industry: 'Data Cloud' },
  { name: 'Databricks', domain: 'databricks.com', officialWebsite: 'https://www.databricks.com', careersUrl: 'https://boards.greenhouse.io/databricks', country: 'Global / India', industry: 'Data & AI', atsProvider: 'greenhouse', atsIdentifier: 'databricks' },
  { name: 'Stripe', domain: 'stripe.com', officialWebsite: 'https://stripe.com', careersUrl: 'https://boards.greenhouse.io/stripe', country: 'Global / India', industry: 'Fintech', atsProvider: 'greenhouse', atsIdentifier: 'stripe' },
  { name: 'Figma', domain: 'figma.com', officialWebsite: 'https://www.figma.com', careersUrl: 'https://boards.greenhouse.io/figma', country: 'Global', industry: 'Design Software', atsProvider: 'greenhouse', atsIdentifier: 'figma' },
  { name: 'Linear', domain: 'linear.app', officialWebsite: 'https://linear.app', careersUrl: 'https://jobs.ashbyhq.com/linear', country: 'Remote', industry: 'Developer Tools', atsProvider: 'ashby', atsIdentifier: 'linear' },
  { name: 'Notion', domain: 'notion.so', officialWebsite: 'https://www.notion.so', careersUrl: 'https://jobs.ashbyhq.com/notion', country: 'Global / India', industry: 'Productivity', atsProvider: 'ashby', atsIdentifier: 'notion' },
  { name: 'Vercel', domain: 'vercel.com', officialWebsite: 'https://vercel.com', careersUrl: 'https://boards.greenhouse.io/vercel', country: 'Remote', industry: 'Cloud Platform', atsProvider: 'greenhouse', atsIdentifier: 'vercel' },
  { name: 'Supabase', domain: 'supabase.com', officialWebsite: 'https://supabase.com', careersUrl: 'https://jobs.ashbyhq.com/supabase', country: 'Remote', industry: 'Database & Cloud', atsProvider: 'ashby', atsIdentifier: 'supabase' },
  { name: 'OpenAI', domain: 'openai.com', officialWebsite: 'https://openai.com', careersUrl: 'https://jobs.ashbyhq.com/openai', country: 'Global', industry: 'AI Research', atsProvider: 'ashby', atsIdentifier: 'openai' },
  { name: 'Anthropic', domain: 'anthropic.com', officialWebsite: 'https://www.anthropic.com', careersUrl: 'https://boards.greenhouse.io/anthropic', country: 'Global', industry: 'AI Research', atsProvider: 'greenhouse', atsIdentifier: 'anthropic' },
  { name: 'Grafana Labs', domain: 'grafana.com', officialWebsite: 'https://grafana.com', careersUrl: 'https://boards.greenhouse.io/grafanalabs', country: 'Remote', industry: 'Observability', atsProvider: 'greenhouse', atsIdentifier: 'grafanalabs' },
  { name: 'HashiCorp', domain: 'hashicorp.com', officialWebsite: 'https://www.hashicorp.com', careersUrl: 'https://boards.greenhouse.io/hashicorp', country: 'Global', industry: 'Cloud Infrastructure', atsProvider: 'greenhouse', atsIdentifier: 'hashicorp' },
  { name: 'Elastic', domain: 'elastic.co', officialWebsite: 'https://www.elastic.co', careersUrl: 'https://boards.greenhouse.io/elastic', country: 'Global / India', industry: 'Search & Data', atsProvider: 'greenhouse', atsIdentifier: 'elastic' },
  { name: 'Confluent', domain: 'confluent.io', officialWebsite: 'https://www.confluent.io', careersUrl: 'https://jobs.ashbyhq.com/confluent', country: 'Global / India', industry: 'Data Streaming', atsProvider: 'ashby', atsIdentifier: 'confluent' },
  { name: 'Twilio', domain: 'twilio.com', officialWebsite: 'https://www.twilio.com', careersUrl: 'https://boards.greenhouse.io/twilio', country: 'Global / India', industry: 'Cloud Comms', atsProvider: 'greenhouse', atsIdentifier: 'twilio' },

  // ── Indian Product, SaaS & Startups ─────────────────────────────────────────
  { name: 'Zoho', domain: 'zoho.com', officialWebsite: 'https://www.zoho.com', careersUrl: 'https://www.zoho.com/careers/', country: 'India', industry: 'SaaS' },
  { name: 'Freshworks', domain: 'freshworks.com', officialWebsite: 'https://www.freshworks.com', careersUrl: 'https://jobs.smartrecruiters.com/Freshworks', country: 'India', industry: 'SaaS', atsProvider: 'smartrecruiters', atsIdentifier: 'Freshworks' },
  { name: 'Razorpay', domain: 'razorpay.com', officialWebsite: 'https://razorpay.com', careersUrl: 'https://boards.greenhouse.io/razorpaysoftwareprivatelimited', country: 'India', industry: 'Fintech', atsProvider: 'greenhouse', atsIdentifier: 'razorpaysoftwareprivatelimited' },
  { name: 'PhonePe', domain: 'phonepe.com', officialWebsite: 'https://www.phonepe.com', careersUrl: 'https://boards.greenhouse.io/phonepe', country: 'India', industry: 'Fintech', atsProvider: 'greenhouse', atsIdentifier: 'phonepe' },
  { name: 'Paytm', domain: 'paytm.com', officialWebsite: 'https://paytm.com', careersUrl: 'https://paytm.com/careers/', country: 'India', industry: 'Fintech' },
  { name: 'Flipkart', domain: 'flipkart.com', officialWebsite: 'https://www.flipkart.com', careersUrl: 'https://www.flipkartcareers.com/', country: 'India', industry: 'E-Commerce' },
  { name: 'Meesho', domain: 'meesho.com', officialWebsite: 'https://www.meesho.io', careersUrl: 'https://www.meesho.io/jobs', country: 'India', industry: 'E-Commerce' },
  { name: 'Swiggy', domain: 'swiggy.com', officialWebsite: 'https://www.swiggy.com', careersUrl: 'https://careers.swiggy.com/', country: 'India', industry: 'Consumer Tech' },
  { name: 'Zomato', domain: 'zomato.com', officialWebsite: 'https://www.zomato.com', careersUrl: 'https://www.zomato.com/careers', country: 'India', industry: 'Consumer Tech' },
  { name: 'Zepto', domain: 'zeptonow.com', officialWebsite: 'https://www.zeptonow.com', careersUrl: 'https://www.zeptonow.com/careers', country: 'India', industry: 'Quick Commerce' },
  { name: 'CRED', domain: 'cred.club', officialWebsite: 'https://cred.club', careersUrl: 'https://careers.cred.club/', country: 'India', industry: 'Fintech' },
  { name: 'Groww', domain: 'groww.in', officialWebsite: 'https://groww.in', careersUrl: 'https://groww.in/careers', country: 'India', industry: 'Fintech' },
  { name: 'Zerodha', domain: 'zerodha.com', officialWebsite: 'https://zerodha.com', careersUrl: 'https://zerodha.com/careers/', country: 'India', industry: 'Fintech' },
  { name: 'BrowserStack', domain: 'browserstack.com', officialWebsite: 'https://www.browserstack.com', careersUrl: 'https://www.browserstack.com/careers', country: 'India', industry: 'Developer Tools' },
  { name: 'Postman', domain: 'postman.com', officialWebsite: 'https://www.postman.com', careersUrl: 'https://boards.greenhouse.io/postman', country: 'India / Global', industry: 'Developer Tools', atsProvider: 'greenhouse', atsIdentifier: 'postman' },
  { name: 'Chargebee', domain: 'chargebee.com', officialWebsite: 'https://www.chargebee.com', careersUrl: 'https://www.chargebee.com/careers/', country: 'India / Global', industry: 'SaaS' },
  { name: 'Zeta', domain: 'zeta.tech', officialWebsite: 'https://www.zeta.tech', careersUrl: 'https://careers.zeta.tech/', country: 'India', industry: 'Fintech' },
  { name: 'Dream11', domain: 'dreamsports.group', officialWebsite: 'https://www.dreamsports.group', careersUrl: 'https://www.dreamsports.group/careers/', country: 'India', industry: 'Sports Tech' },
  { name: 'Nykaa', domain: 'nykaa.com', officialWebsite: 'https://www.nykaa.com', careersUrl: 'https://www.nykaa.com/careers', country: 'India', industry: 'E-Commerce' },
  { name: 'Ola Electric', domain: 'olaelectric.com', officialWebsite: 'https://www.olaelectric.com', careersUrl: 'https://www.olaelectric.com/careers', country: 'India', industry: 'EV & Mobility' },
  { name: 'PayU', domain: 'payu.in', officialWebsite: 'https://payu.in', careersUrl: 'https://corporate.payu.com/careers/', country: 'India / Global', industry: 'Fintech' },
  { name: 'InMobi', domain: 'inmobi.com', officialWebsite: 'https://www.inmobi.com', careersUrl: 'https://www.inmobi.com/company/careers', country: 'India', industry: 'AdTech' },
  { name: 'Druva', domain: 'druva.com', officialWebsite: 'https://www.druva.com', careersUrl: 'https://www.druva.com/about/careers/', country: 'India / Global', industry: 'Cloud Security' },
  { name: 'Icertis', domain: 'icertis.com', officialWebsite: 'https://www.icertis.com', careersUrl: 'https://www.icertis.com/company/careers/', country: 'India / Global', industry: 'Enterprise SaaS' },
  { name: 'MakeMyTrip', domain: 'makemytrip.com', officialWebsite: 'https://www.makemytrip.com', careersUrl: 'https://careers.makemytrip.com/', country: 'India', industry: 'Travel Tech' },
  { name: 'Airtel Digital', domain: 'airtel.in', officialWebsite: 'https://www.airtel.in', careersUrl: 'https://careers.airtel.com/', country: 'India', industry: 'Telecom & Digital' },
  { name: 'Jio Platforms', domain: 'jio.com', officialWebsite: 'https://www.jio.com', careersUrl: 'https://careers.jio.com/', country: 'India', industry: 'Telecom & Digital' },
  { name: 'Myntra', domain: 'myntra.com', officialWebsite: 'https://www.myntra.com', careersUrl: 'https://careers.myntra.com/', country: 'India', industry: 'E-Commerce' },
  { name: 'Urban Company', domain: 'urbancompany.com', officialWebsite: 'https://www.urbancompany.com', careersUrl: 'https://careers.urbancompany.com/', country: 'India', industry: 'Consumer Tech' },
  { name: 'ShareChat', domain: 'sharechat.com', officialWebsite: 'https://sharechat.com', careersUrl: 'https://sharechat.com/careers', country: 'India', industry: 'Social & AI' },

  // ── Big 4 Consulting & Global Finance ───────────────────────────────────────
  { name: 'Deloitte', domain: 'deloitte.com', officialWebsite: 'https://www2.deloitte.com', careersUrl: 'https://jobsindia.deloitte.com/', country: 'Global / India', industry: 'Consulting' },
  { name: 'EY', domain: 'ey.com', officialWebsite: 'https://www.ey.com', careersUrl: 'https://careers.ey.com/', country: 'Global / India', industry: 'Consulting' },
  { name: 'KPMG', domain: 'kpmg.com', officialWebsite: 'https://kpmg.com', careersUrl: 'https://kpmg.com/in/en/home/careers.html', country: 'Global / India', industry: 'Consulting' },
  { name: 'PwC', domain: 'pwc.com', officialWebsite: 'https://www.pwc.com', careersUrl: 'https://www.pwc.in/careers.html', country: 'Global / India', industry: 'Consulting' },
  { name: 'JPMorgan Chase', domain: 'jpmorganchase.com', officialWebsite: 'https://www.jpmorganchase.com', careersUrl: 'https://careers.jpmorgan.com/', country: 'Global / India', industry: 'Banking & Fintech' },
  { name: 'Goldman Sachs', domain: 'goldmansachs.com', officialWebsite: 'https://www.goldmansachs.com', careersUrl: 'https://www.goldmansachs.com/careers', country: 'Global / India', industry: 'Investment Banking' },
  { name: 'Morgan Stanley', domain: 'morganstanley.com', officialWebsite: 'https://www.morganstanley.com', careersUrl: 'https://www.morganstanley.com/people-opportunities', country: 'Global / India', industry: 'Investment Banking' },
  { name: 'Barclays', domain: 'barclays.com', officialWebsite: 'https://home.barclays', careersUrl: 'https://search.jobs.barclays/', country: 'Global / India', industry: 'Banking' },
  { name: 'HSBC', domain: 'hsbc.com', officialWebsite: 'https://www.hsbc.com', careersUrl: 'https://www.hsbc.com/careers', country: 'Global / India', industry: 'Banking' },
  { name: 'Mastercard', domain: 'mastercard.com', officialWebsite: 'https://www.mastercard.com', careersUrl: 'https://careers.mastercard.com/', country: 'Global / India', industry: 'Payments & Fintech' },
  { name: 'NielsenIQ', domain: 'nielseniq.com', officialWebsite: 'https://nielseniq.com', careersUrl: 'https://nielseniq.com/global/en/careers/', country: 'Global', industry: 'Consumer Intelligence', atsProvider: 'smartrecruiters', atsIdentifier: 'NielsenIQ' },
  { name: 'Visa', domain: 'visa.com', officialWebsite: 'https://www.visa.com', careersUrl: 'https://www.visa.co.in/careers.html', country: 'Global / India', industry: 'Payments & Fintech', atsProvider: 'smartrecruiters', atsIdentifier: 'Visa' },
  { name: 'American Express', domain: 'americanexpress.com', officialWebsite: 'https://www.americanexpress.com', careersUrl: 'https://www.americanexpress.com/en-us/careers/', country: 'Global / India', industry: 'Financial Services' },

  // ── Engineering, Hardware & Industrial Tech ─────────────────────────────────
  { name: 'Siemens', domain: 'siemens.com', officialWebsite: 'https://www.siemens.com', careersUrl: 'https://jobs.siemens.com/', country: 'Global / India', industry: 'Industrial & Software' },
  { name: 'Bosch', domain: 'bosch.com', officialWebsite: 'https://www.bosch.com', careersUrl: 'https://jobs.smartrecruiters.com/Bosch', country: 'Global / India', industry: 'Engineering & Mobility', atsProvider: 'smartrecruiters', atsIdentifier: 'Bosch' },
  { name: 'Samsung', domain: 'samsung.com', officialWebsite: 'https://www.samsung.com', careersUrl: 'https://www.samsung.com/in/about-us/careers/', country: 'Global / India', industry: 'Electronics & R&D' },
  { name: 'Dell Technologies', domain: 'dell.com', officialWebsite: 'https://www.dell.com', careersUrl: 'https://jobs.dell.com/', country: 'Global / India', industry: 'Hardware & Cloud' },
  { name: 'HP Inc.', domain: 'hp.com', officialWebsite: 'https://www.hp.com', careersUrl: 'https://jobs.hp.com/', country: 'Global / India', industry: 'Hardware & Software' },
  { name: 'Lenovo', domain: 'lenovo.com', officialWebsite: 'https://www.lenovo.com', careersUrl: 'https://jobs.lenovo.com/', country: 'Global / India', industry: 'Hardware & AI' },
  { name: 'PayPal', domain: 'paypal.com', officialWebsite: 'https://www.paypal.com', careersUrl: 'https://careers.pypl.com/', country: 'Global / India', industry: 'Fintech' },
  { name: 'Uber', domain: 'uber.com', officialWebsite: 'https://www.uber.com', careersUrl: 'https://www.uber.com/us/en/careers/', country: 'Global / India', industry: 'Mobility & Tech' },
  { name: 'Airbnb', domain: 'airbnb.com', officialWebsite: 'https://www.airbnb.com', careersUrl: 'https://boards.greenhouse.io/airbnb', country: 'Global / India', industry: 'Travel Tech', atsProvider: 'greenhouse', atsIdentifier: 'airbnb' },
  { name: 'Netflix', domain: 'netflix.com', officialWebsite: 'https://www.netflix.com', careersUrl: 'https://jobs.netflix.com/', country: 'Global', industry: 'Streaming & AI' },
  { name: 'LinkedIn', domain: 'linkedin.com', officialWebsite: 'https://www.linkedin.com', careersUrl: 'https://careers.linkedin.com/', country: 'Global / India', industry: 'Professional Network' },
  { name: 'Spotify', domain: 'spotify.com', officialWebsite: 'https://www.spotify.com', careersUrl: 'https://www.lifeatspotify.com/jobs', country: 'Global', industry: 'Audio & Tech' },
  { name: 'Pinterest', domain: 'pinterest.com', officialWebsite: 'https://www.pinterest.com', careersUrl: 'https://boards.greenhouse.io/pinterest', country: 'Global', industry: 'Visual Discovery', atsProvider: 'greenhouse', atsIdentifier: 'pinterest' },
  { name: 'Dropbox', domain: 'dropbox.com', officialWebsite: 'https://www.dropbox.com', careersUrl: 'https://boards.greenhouse.io/dropbox', country: 'Remote', industry: 'Cloud Storage', atsProvider: 'greenhouse', atsIdentifier: 'dropbox' },
];

export const seedCuratedEmployers = async (names = null) => {
  const existing = await listAllCompaniesRaw();
  const byId = new Set(existing.map((c) => c.companyId));
  const byDomain = new Set(existing.map((c) => String(c.officialDomain || c.domain || '').toLowerCase()).filter(Boolean));
  let inserted = 0;
  for (const emp of CURATED_VERIFIED_EMPLOYERS) {
    if (names && !names.has(emp.name.toLowerCase())) continue;
    const companyId = makeCompanyId(emp.domain);
    if (byId.has(companyId) || byDomain.has(emp.domain.toLowerCase())) continue;
    await upsertCompany({
      companyId,
      name: emp.name,
      domain: emp.domain,
      officialDomain: emp.domain,
      officialWebsite: emp.officialWebsite,
      careersUrl: emp.careersUrl,
      country: emp.country,
      industry: emp.industry,
      atsProvider: emp.atsProvider || '',
      atsIdentifier: emp.atsIdentifier || '',
      atsCompanySlug: emp.atsIdentifier || '',
      verificationStatus: 'verified',
      verificationConfidence: 0.95,
      sourceReferences: ['curated_verified_employers'],
      discoveredAt: new Date().toISOString(),
      lastVerifiedAt: new Date().toISOString(),
      enabled: true,
    });
    inserted += 1;
  }
  return { totalCurated: CURATED_VERIFIED_EMPLOYERS.length, inserted };
};

/**
 * Idempotently integrate the verified MatchVerse-referenced ATS board registry (909 boards)
 * into SkillVerse's Firestore companies collection without overwriting verified domains or duplicating boards.
 */
export const seedConfirmedAtsBoards = async ({ providers = null, limit = 0, existingCompanies = null } = {}) => {
  const boards = getConfirmedAtsBoards();
  const allowedProviders = Array.isArray(providers) && providers.length
    ? new Set(providers.map((p) => String(p).toLowerCase()))
    : null;
  const existing = existingCompanies || (await listAllCompaniesRaw());
  const byBoardKey = new Set();
  const byId = new Map();
  for (const c of existing) {
    if (c.companyId) byId.set(c.companyId, c);
    if (c.atsProvider && c.atsIdentifier) {
      byBoardKey.add(`${String(c.atsProvider).toLowerCase()}:${String(c.atsIdentifier).toLowerCase()}`);
    }
    for (const b of c.careerBoards || []) {
      if (b?.atsProvider && b?.atsIdentifier) {
        byBoardKey.add(`${String(b.atsProvider).toLowerCase()}:${String(b.atsIdentifier).toLowerCase()}`);
      }
    }
  }

  let inserted = 0;
  let skipped = 0;
  const nowIso = new Date().toISOString();
  for (const board of boards) {
    if (limit > 0 && inserted >= limit) break;
    const provider = String(board.atsProvider || '').toLowerCase();
    const identifier = String(board.atsIdentifier || '').trim();
    if (!provider || !identifier) {
      skipped += 1;
      continue;
    }
    if (allowedProviders && !allowedProviders.has(provider)) continue;
    const boardKey = `${provider}:${identifier.toLowerCase()}`;
    if (byBoardKey.has(boardKey)) {
      skipped += 1;
      continue;
    }

    const companyId = makeCompanyId(`${board.name || identifier}-${provider}`);
    if (byId.has(companyId)) {
      skipped += 1;
      continue;
    }

    const careersUrl =
      provider === 'greenhouse' ? `https://boards.greenhouse.io/${identifier}`
        : provider === 'lever' ? `https://jobs.lever.co/${identifier}`
          : provider === 'ashby' ? `https://jobs.ashbyhq.com/${identifier}`
            : provider === 'workable' ? `https://apply.workable.com/${identifier}`
              : provider === 'smartrecruiters' ? `https://jobs.smartrecruiters.com/${identifier}`
                : provider === 'recruitee' ? `https://${identifier}.recruitee.com`
                  : provider === 'rippling' ? `https://ats.rippling.com/${identifier}`
                    : provider === 'teamtailor' ? `https://${identifier}.teamtailor.com`
                      : provider === 'breezy' ? `https://${identifier}.breezy.hr`
                        : provider === 'pinpoint' ? `https://${identifier}.pinpointhq.com`
                          : provider === 'jazzhr' ? `https://${identifier}.applytojob.com`
                            : provider === 'bamboohr' ? `https://${identifier}.bamboohr.com/careers`
                              : provider === 'personio' ? `https://${identifier}.jobs.personio.de`
                                : provider === 'workday' && identifier.includes('|')
                                  ? (() => {
                                      const [t, cl, s] = identifier.split('|');
                                      return t && cl && s ? `https://${t}.${cl}.myworkdayjobs.com/${encodeURIComponent(s)}` : '';
                                    })()
                                  : '';

    const doc = {
      companyId,
      name: board.name || identifier,
      domain: '',
      officialDomain: '',
      officialWebsite: '',
      careersUrl,
      country: 'Global',
      industry: 'Technology',
      atsProvider: provider,
      atsIdentifier: identifier,
      atsCompanySlug: identifier,
      careerBoards: [{ atsProvider: provider, atsIdentifier: identifier, careerUrl: careersUrl, verified: true }],
      verificationStatus: 'verified',
      verificationConfidence: 0.9,
      sourceReferences: [board.source || 'confirmed_ats_boards', board.evidence].filter(Boolean),
      discoveredAt: nowIso,
      lastVerifiedAt: nowIso,
      enabled: true,
    };
    await upsertCompany(doc);
    byBoardKey.add(boardKey);
    byId.set(companyId, doc);
    inserted += 1;
  }
  return { totalBoards: boards.length, inserted, skipped };
};
