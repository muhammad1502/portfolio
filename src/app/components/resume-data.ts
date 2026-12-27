export interface LabeledBullet {
  label: string;
  text: string;
}

export interface Role {
  label: string;
  text: string;
  description?: string;
  href?: string;
}

export interface ResumeEntry {
  id: string;
  period: string;
  title: string;
  subtitle?: string;
  meta?: string;
  description?: string;
  bullets?: string[];
  sections?: LabeledBullet[];
  roles?: Role[];
  href?: string;
  tag?: string;
  /** Headline numbers for the tile. Each value + label restates a metric that
   *  already appears in this entry's copy. Never add a figure that isn't. */
  stats?: Stat[];
  /** Optional step-by-step summary, shown in the details modal after the first section. */
  flow?: Flow;
}

export interface Flow {
  title: string;
  steps: string[];
}

export interface Stat {
  value: string;
  label: string;
}

export interface LabeledLink {
  id: string;
  label: string;
  value: string;
  href?: string;
}

export interface SkillGroup {
  id: string;
  label: string;
  value: string;
}

export interface Project {
  id: string;
  name: string;
  /** What it is, e.g. "Browser extension". */
  kind: string;
  description: string;
  /** One line for the CV. */
  cvLine: string;
  points: string[];
  tech: string;
  href: string;
  /** Optional long-form write-up, shown in the details modal. */
  writeup?: ResumeEntry;
}

/** An anonymized write-up of a real investigation: no client, host, user or IP details. */
export interface CaseStudy {
  id: string;
  /** Type of work and main tool, e.g. "False positive · Elastic Defend". */
  kind: string;
  title: string;
  summary: string;
  tools: string;
  writeup: ResumeEntry;
}

/** The one piece of work shown first, right after About. Its write-up opens in the details modal. */
export interface FeaturedWork {
  id: string;
  kind: string;
  title: string;
  line: string;
  stats: Stat[];
  guardrails: string;
  writeup: ResumeEntry;
}

/** One of the two main strengths. `proof` is an existing entry, opened in the details modal. */
export interface Strength {
  id: string;
  kind: string;
  title: string;
  text: string;
  proof: ResumeEntry;
}

export interface Certification {
  id: string;
  name: string;
  issuer: string;
  /** What kind of credential it is, e.g. "Certification" vs "Course certificate". */
  kind: string;
  note?: string;
}

export const profile = {
  name: 'Muhammad Abdullah',
  title: 'Security Operations Analyst',
  location: 'Islamabad, PK',
  // One-line summary under the title. Every claim here is backed by an entry below.
  tagline:
    'I work in security operations for North American enterprise clients, from alert triage and threat hunting to ransomware containment.',
  portfolio: 'mabddullah.vercel.app',
  portfolioHref: 'https://mabddullah.vercel.app',
  // Third-person summary for the downloadable CV. Every claim is backed below.
  cvSummary:
    'Security operations analyst with two years of SOC, incident response and IT operations work for North American enterprise clients. Built a Python auto-triage pipeline that closed 1,210 alerts with verified evidence in its first three weeks, investigates 100+ alerts a week in Elastic SIEM and Microsoft 365 Defender, and supported the response to an active, threat actor-led ransomware attack. Also designs and builds accessible websites using AI-assisted development.',
  site: 'linkedin.com/in/mabddullah',
  siteHref: 'https://www.linkedin.com/in/mabddullah',
  about: [
    "I'm a security operations analyst at Ninpo Inc., working remotely in the SOC for North American enterprise clients. For the past **two years** I've triaged alerts, hunted threats and helped contain incidents, including an **active, threat actor-led ransomware attack**, where I helped isolate compromised domain controllers and ESXi hosts before large-scale encryption.",
    "I built a Python pipeline that checks routine alerts against the evidence in Elastic and closes them with a written reason, so analysts spend their time on the ones that matter. Each week I also investigate **100+ alerts** in Elastic SIEM and Microsoft 365 Defender across **150+** monitored client environments. Alongside the SOC work I keep Canadian client environments running: Microsoft 365 tenant administration, firewall and VPN configuration, and endpoint provisioning.",
    'I also design and build websites. I use AI coding tools for the build and put my own time into layout, accessibility and user experience. This site is one example.',
  ],
};

export const contacts: LabeledLink[] = [
  { id: 'email', label: 'Email', value: 'muhammaddabddullah@outlook.com', href: 'mailto:muhammaddabddullah@outlook.com' },
  { id: 'linkedin', label: 'LinkedIn', value: 'in/mabddullah', href: 'https://www.linkedin.com/in/mabddullah' },
  { id: 'github', label: 'GitHub', value: 'muhammad1502', href: 'https://github.com/muhammad1502' },
];

// Current role first, then the rest newest to oldest.
export const experience: ResumeEntry[] = [
  {
    id: 'ninpo',
    period: 'Oct 2024 to present',
    title: 'Security Operations Analyst',
    subtitle: 'Ninpo Inc.',
    href: 'https://www.ninpo.com/en/',
    meta: 'Ottawa, Canada · Remote',
    description:
      'SOC analyst for a Canadian cybersecurity firm. I handle threat detection, incident response and IT operations for **70+** North American client organizations across **150+** monitored environments.',
    sections: [
      {
        label: 'Triage automation',
        text: 'Built a Python auto-triage pipeline for our alert queue using AI-assisted development. Each alert is matched against narrowly scoped rules that confirm the evidence in Elastic with ES|QL before closing it with a written reason, and anything it cannot clear goes to Slack for an analyst. In its first three weeks it closed **1,210** alerts and escalated **412** for review.',
      },
      {
        label: 'Incident response',
        text: 'Supported the response to an active, **threat actor-led** ransomware attack by isolating compromised domain controllers and ESXi hosts before large-scale encryption. Across other incidents I have isolated or confirmed the isolation of about **30** hosts.',
      },
      {
        label: 'Threat hunting and triage',
        text: 'Investigate **100+** alerts a week in Elastic SIEM and classify phishing in Perception Point with **95%+** accuracy. Findings have ranged from compromised VPN credentials to unauthorized RDP lateral movement. I have written **2,200+** investigation notes on more than 1,900 tickets.',
      },
      {
        label: 'Investigations',
        text: 'Flagged sign-ins from an anonymous hosting network and had the account locked as a precaution; the follow-up showed a stolen session token replay that Conditional Access blocked. Also helped trace unauthorized online distribution of a client\'s films across search engines, torrent sites and dark web search engines.',
      },
      {
        label: 'Email security',
        text: 'Added every user to the email-security VIP list across **10** client tenants, so impersonation protection covers the whole company, and documented them in our IT documentation system.',
      },
      {
        label: 'Detection engineering',
        text: 'Tuned SIEM detection rules with engineering, cutting false positives by **20%** using baseline behavior analysis and log correlation.',
      },
      {
        label: 'Endpoint hardening',
        text: 'Audited Elastic EDR health across hybrid environments and fixed hosts where anti-tampering protection had been turned off, reaching **100%** telemetry coverage.',
      },
      {
        label: 'IT operations and Microsoft 365',
        text: 'Administer Microsoft 365 tenants through Pax8, configure VPNs and firewall updates and provision endpoints for new hires. Resolved **100+** IT support tickets in Zoho Desk in 2026, from Microsoft 365 mail and access to onboarding, offboarding, laptops, VPN and business apps such as QuickBooks, and reviewed and decided on requests to connect AI tools to Microsoft 365.',
      },
      {
        label: 'Reporting',
        text: 'Built incident metrics mapped to MITRE ATT&CK, giving leadership clear data on adversary tactics, techniques and procedures (TTPs).',
      },
    ],
    stats: [
      { value: '1,210', label: 'alerts auto-closed with verified evidence in three weeks' },
      { value: '100+', label: 'alerts investigated each week in Elastic SIEM' },
      { value: '95%+', label: 'phishing classification accuracy' },
      { value: '20%', label: 'fewer false positives after rule tuning' },
    ],
  },
  {
    id: 'afterdesk',
    period: 'Jul 2026 to Aug 2026',
    title: 'Product Growth & Strategy',
    subtitle: 'AfterDesk · Independent Product',
    meta: 'Remote',
    description:
      'Built the product and growth groundwork for AfterDesk, an after-sales case manager for small online sellers that keeps the evidence with every case.',
    sections: [
      {
        label: 'Product strategy',
        text: 'Defined the case workflow: the customer report, evidence, deadlines, resolution, third-party recovery and the financial outcome.',
      },
      {
        label: 'Acquisition and activation',
        text: 'Built a public site with transparent pilot pricing, an interactive product demo and a protected pilot workspace, so prospects can go from first visit to trying the product.',
      },
      {
        label: 'Trust and readiness',
        text: 'Wrote **37** linked notes on product, architecture, security, API and ethics, and documented the privacy policy and terms, evidence-security boundaries and pilot release risks.',
      },
    ],
    stats: [{ value: '37', label: 'linked notes on product, architecture, security, API and ethics' }],
  },
  {
    id: 'fitsmart-growth',
    period: 'Jul 2026',
    title: 'Product Growth Auditor',
    subtitle: 'FitSmart AI · Project Contribution',
    meta: 'Remote',
    description:
      'Ran an evidence-based UX and growth review of an AI fitness and nutrition app and turned its risks into a remediation plan the team could implement.',
    sections: [
      {
        label: 'Growth and monetization',
        text: 'Audited nine product areas and designed clearer quota visibility, plan-aware paywalls, pricing guardrails and retention flows, plus a measured path toward token or credit pricing.',
      },
      {
        label: 'Conversion and trust',
        text: 'Gave upgrade prompts more context, made payments safer and removed misleading "unlimited" language. Users who hit a limit keep what they were doing, and product claims now match how the system actually behaves.',
      },
      {
        label: 'Product quality',
        text: 'Specified and validated fixes for accessibility, data integrity, AI routing and usage observability, covering **37** audited icon controls with **18/18** Worker tests passing.',
      },
    ],
    stats: [
      { value: '9', label: 'product areas audited' },
      { value: '37', label: 'icon controls audited' },
      { value: '18/18', label: 'Worker tests passing' },
    ],
  },
];

// Public repos on github.com/muhammad1502. Descriptions restate each README.
export const projects: Project[] = [
  {
    id: 'gitlab-triage',
    name: 'GitLab Triage Accelerator',
    kind: 'Browser extension',
    description:
      'Speeds up high-volume security triage in GitLab for L1 and L2 analysts by removing the repetitive manual work: entering common findings, assigning leads and closing issues.',
    cvLine: 'Quick actions and hotkeys that speed up high-volume GitLab security triage for L1 and L2 analysts.',
    points: [
      'Custom quick actions for your own triage categories and slash commands',
      'Alt + key hotkeys that trigger an action instantly',
      'A floating action bar that stays in reach while you scroll',
      "Works with GitLab's single-page app by watching for page changes",
    ],
    tech: 'JavaScript · Chrome, Brave, Edge and Kiwi on Android',
    href: 'https://github.com/muhammad1502/gitlab-automator',
    // Written only from the project's README; no invented metrics or claims.
    writeup: {
      id: 'writeup-gitlab-triage',
      period: 'Write-up · 2026',
      title: 'Taking the repetitive clicks out of GitLab triage',
      subtitle: 'GitLab Triage Accelerator',
      meta: 'Browser extension',
      href: 'https://github.com/muhammad1502/gitlab-automator',
      description:
        'Why I built a browser extension for security analysts who triage in GitLab, and how it works.',
      sections: [
        {
          label: 'The problem',
          text: 'High-volume security triage involves the same manual steps on issue after issue: entering common findings, assigning a lead and closing the issue. Doing that by hand slows the response down and makes mistakes more likely.',
        },
        {
          label: 'Who it is for',
          text: 'L1 and L2 cybersecurity analysts who work through security findings as GitLab issues.',
        },
        {
          label: 'The approach',
          text: 'Rather than changing GitLab itself, the extension adds a customizable automation layer on top of the GitLab page, so a multi-step triage response runs from a single click or keyboard shortcut.',
        },
        {
          label: 'How it works',
          text: "Analysts define their own quick actions, each a triage category and the slash commands behind it, on the extension's options page, and give each one an Alt + key shortcut. On a GitLab issue, a floating action bar keeps those actions in reach while scrolling. GitLab is a single-page app that swaps content without full page loads, so the extension watches for page changes with MutationObservers and the actions keep working as you move between issues.",
        },
        {
          label: 'Where it runs',
          text: 'Chrome, Brave and Edge on desktop, and Kiwi Browser on Android, installed as an unpacked extension.',
        },
      ],
    },
  },
  {
    id: 'vt-extension',
    name: 'VT Extension',
    kind: 'Browser extension',
    description:
      'Right-click any selected IP address, URL, file hash or domain and check it on VirusTotal straight away.',
    cvLine: 'Right-click a selected IP, URL, hash or domain to check it on VirusTotal (Manifest V3).',
    points: [
      'One right-click opens the VirusTotal result in a new tab',
      'Manifest V3 with a lightweight background service worker',
      'No data collection: lookups go straight to VirusTotal',
    ],
    tech: 'JavaScript · Manifest V3 · Chrome, Brave and Edge · MIT licence',
    href: 'https://github.com/muhammad1502/vt-extension',
  },
  {
    id: 'vt-checker',
    name: 'VT Checker for Android',
    kind: 'Android app',
    description:
      'Adds "Check on VirusTotal" to the Android text-selection menu, so an IP address, domain or URL can be checked from any app.',
    cvLine: 'Adds "Check on VirusTotal" to the text-selection menu in any Android app.',
    points: [
      "Works system-wide through Android's text-selection menu",
      'No API key needed: it opens a VirusTotal search in the browser',
      'Runs invisibly and closes as soon as the lookup opens',
    ],
    tech: 'Android 6.0 or later',
    href: 'https://github.com/muhammad1502/vt-checker-android',
  },
];

// Featured first: the automation work, with its write-up in the details modal.
export const featured: FeaturedWork = {
  id: 'featured-autotriage',
  kind: 'Automation · Python and Elastic',
  title: 'Closing routine alerts only with proof',
  line: 'A Python pipeline that checks each routine alert against the evidence in Elastic before closing it with a written reason, and hands everything else to an analyst.',
  stats: [
    { value: '1,210', label: 'alerts closed with verified evidence' },
    { value: '412', label: 'escalated for analyst review' },
    { value: '3 weeks', label: 'from launch' },
  ],
  guardrails: 'Every rule is scoped to one client and one exact behavior. High-risk alerts always go to a person.',
  writeup: {
    id: 'writeup-case-autotriage',
    period: 'Case study',
    title: 'Closing routine alerts only with proof',
    subtitle: 'SOC automation',
    meta: 'Internal tooling',
    description: 'How I automated routine alert triage without letting the automation guess.',
    flow: {
      title: 'How the pipeline works',
      steps: [
        'Alert arrives in the queue',
        'Matched against client-scoped rules',
        'Evidence verified in Elastic with ES|QL',
        'Closed with a written reason, or sent to an analyst',
      ],
    },
    sections: [
      {
        label: 'The problem',
        text: 'Our SOC works every alert as a GitLab issue. A large share were routine: signed software updaters, RMM and Group Policy scripts, a user signing in from their own phone. Each one still needed an analyst to open it, check the evidence and write a closing reason.',
      },
      {
        label: 'The approach',
        text: 'I built a Python job that reads the queue every five minutes during my shift. It never trusts the alert text on its own. For each candidate rule it queries Elastic with ES|QL to confirm the evidence: the code-signing publisher, the full process tree back to the script or service that started it, or whether a sign-in matches the user and network the client normally sees.',
      },
      {
        label: 'Guardrails',
        text: 'Every rule is scoped to one client and one exact behavior, so a pattern that is normal for one environment is never trusted in another. High-risk alert types, such as malware prevention and memory dump alerts, always go to a person. Anything the pipeline cannot clear is posted to a Slack channel with a direct link, so nothing waits unseen.',
      },
      {
        label: 'How it grows',
        text: 'When a flagged alert is confirmed benign after investigation, that pattern becomes a new scoped rule, tested against the real alert the same day. Indicators can be enriched with VirusTotal lookups, but a reputation score never closes an alert on its own.',
      },
      {
        label: 'The outcome',
        text: 'In its first three weeks the pipeline closed **1,210** alerts, each with a written reason backed by Elastic data, and escalated **412** for analyst review.',
      },
    ],
  },
};

// Shown right after the hero. Every number restates one in the entry it links to.
export const strengths: Strength[] = [
  {
    id: 'strength-automation',
    kind: 'Automation',
    title: 'Repetitive work, automated safely',
    text: 'I turn routine work into automation that checks the evidence and never guesses. My alert triage pipeline closed **1,210** alerts in its first three weeks, each with a written reason, and passed **412** to a person.',
    proof: featured.writeup,
  },
  {
    id: 'strength-security-it',
    kind: 'Security and IT',
    title: 'Security and IT in one person',
    text: 'I investigate threats and keep everyday systems running, from Microsoft 365 and VPNs to laptops and onboarding. I helped contain an active ransomware attack and resolved **100+** IT support tickets in 2026. That suits a small team with no security person yet.',
    proof: experience[0],
  },
];

// Real Ninpo investigations, anonymized: no client names, hostnames, users or IPs.
export const caseStudies: CaseStudy[] = [
  {
    id: 'case-pdf-editor',
    kind: 'Threat intel · Endpoint',
    title: 'A PDF editor that was really an infostealer',
    summary:
      "A threat intel hash match on a client's laptop led to a publicly reported campaign that spread a trojanized PDF editor. I tied the alert to the public research and flagged the machine for isolation.",
    tools: 'Elastic Security · Threat intel indicators · Public sandbox analysis',
    writeup: {
      id: 'writeup-case-pdf-editor',
      period: 'Case study',
      title: 'A PDF editor that was really an infostealer',
      subtitle: 'Threat intel investigation',
      description: 'How I connected a single hash match to a known malware campaign.',
      flow: {
        title: 'How it unfolded',
        steps: [
          'Threat intel hash match on a laptop',
          'Publisher and hashes traced to public research',
          'Matched a known infostealer campaign',
          'Laptop flagged for isolation',
          'Client replaced the machine',
        ],
      },
      sections: [
        {
          label: 'The alert',
          text: "Elastic matched a file on a client's Windows laptop to a threat intel hash indicator. The file came from a signed software publisher, so the signature alone did not explain it.",
        },
        {
          label: 'What I checked',
          text: 'I traced the publisher and the hashes to public research. A national cyber security centre advisory and a sandbox analysis described a campaign that spread a trojanized PDF editor carrying an infostealer and backdoor, which in some cases also enrolled machines into residential proxy networks. The hashes on the laptop were among the publicly reported indicators.',
        },
        {
          label: 'The response',
          text: 'I notified the client that the laptop would be isolated, with the advisory and the sandbox analysis attached so they could see the evidence.',
        },
        {
          label: 'The outcome',
          text: 'Because the machine had likely been infected for some time, the team recommended replacing or re-imaging it, and the client chose to replace it.',
        },
      ],
    },
  },
  {
    id: 'case-wp-login',
    kind: 'Account investigation · WordPress',
    title: 'An admin login nobody expected',
    summary:
      "A security plugin reported a successful administrator sign-in to a client's website from a hosting provider abroad. I ruled out the normal explanations before asking the client.",
    tools: 'Wordfence · Elastic · Microsoft 365 sign-in logs',
    writeup: {
      id: 'writeup-case-wp-login',
      period: 'Case study',
      title: 'An admin login nobody expected',
      subtitle: 'Account investigation',
      description: "How I checked an unexpected administrator sign-in to a client's WordPress site.",
      flow: {
        title: 'How it unfolded',
        steps: [
          'Admin sign-in from a hosting provider abroad',
          "Compared with the site's sign-in history",
          'No failed attempts or lockouts',
          'No matching travel in Microsoft 365',
          'Asked the client to confirm',
          "Former contractor's old account, since removed",
        ],
      },
      sections: [
        {
          label: 'The alert',
          text: 'Wordfence reported a successful sign-in to a WordPress administrator account from an IP address at a hosting provider in Europe, far from where the client works.',
        },
        {
          label: 'What I checked',
          text: "I compared it with the site's sign-in history: earlier administrator sign-ins had all used a different, named account, so this account and location were new. There were no failed attempts or lockouts beforehand, which ruled out password guessing as the route in. I also checked the client's Microsoft 365 sign-ins for any activity from that country, in case someone was traveling. There was none.",
        },
        {
          label: 'Escalation',
          text: 'With no benign explanation in the data, I asked the client to confirm whether the sign-in was expected.',
        },
        {
          label: 'The outcome',
          text: "The client confirmed it was a former contractor's old account. The account has since been removed, and no malicious changes were made.",
        },
      ],
    },
  },
  {
    id: 'case-remote-installer',
    kind: 'Phishing response · Microsoft Defender',
    title: 'A remote-access installer that never ran',
    summary:
      'A user clicked a document-sharing lure and downloaded a ZIP with a trojanized remote-access installer. I showed from the endpoint logs that it was stopped before it ran.',
    tools: 'Microsoft Defender Antivirus · Endpoint process telemetry · Email analysis',
    writeup: {
      id: 'writeup-case-remote-installer',
      period: 'Case study',
      title: 'A remote-access installer that never ran',
      subtitle: 'Phishing response',
      description: 'How I confirmed that a phishing download was contained before it could do anything.',
      flow: {
        title: 'How it unfolded',
        steps: [
          'Document-sharing lure clicked',
          'ZIP archive downloaded',
          'Trojanized remote-access installer inside',
          'Defender quarantined it at download',
          'No execution, persistence or follow-on activity',
        ],
      },
      sections: [
        {
          label: 'The report',
          text: 'A user at a client received an email inviting them to review a project proposal through a document-sharing link. They clicked it and downloaded a ZIP archive.',
        },
        {
          label: 'The file',
          text: 'Inside the ZIP was a trojanized installer for a legitimate remote-access tool, a common way for attackers to get hands-on control of a machine. Microsoft Defender flagged it with a machine-learning trojan detection.',
        },
        {
          label: 'What I checked',
          text: 'I built a timeline from the antivirus event logs and endpoint process data. Defender had quarantined the file at download, before it ran, and there was no sign of execution, persistence or any follow-on activity.',
        },
        {
          label: 'The outcome',
          text: 'I wrote it up as an incident report with the timeline and the evidence. The client called it an awesome report.',
        },
      ],
    },
  },
  {
    id: 'case-aspnet',
    kind: 'False positive · Elastic Defend',
    title: 'A malware alert that was really a compiler',
    summary:
      "Elastic's machine-learning model flagged a new DLL on a client's web server. Tracing the process chain showed it was ASP.NET compiling its own pages.",
    tools: 'Elastic Defend · Kibana · Windows process telemetry',
    writeup: {
      id: 'writeup-case-aspnet',
      period: 'Case study',
      title: 'A malware alert that was really a compiler',
      subtitle: 'False positive investigation',
      description: 'How I worked out that a machine-learning malware alert on an IIS web server was normal ASP.NET behavior.',
      flow: {
        title: 'The process chain',
        steps: [
          'IIS worker process (w3wp.exe)',
          'C# compiler (csc.exe)',
          'cvtres.exe',
          'App_Web_*.dll in ASP.NET Temporary Files',
          'Closed as a false positive',
        ],
      },
      sections: [
        {
          label: 'The alert',
          text: "Elastic Defend's machine-learning malware model flagged a newly written DLL (App_Web_*.dll) on a Windows web server running IIS. Its score, about 0.62, was only just above the 0.58 detection threshold.",
        },
        {
          label: 'What I checked',
          text: 'Instead of treating the file as malicious by default, I traced where it came from. The IIS worker process (w3wp.exe) had started the C# compiler (csc.exe), which then ran cvtres.exe, all under the IIS application pool identity. The DLL was written to the ASP.NET Temporary Files folder, and I reviewed the compiler command line as well.',
        },
        {
          label: 'Why it was benign',
          text: 'That chain is how ASP.NET dynamic compilation works: IIS compiles site code into DLLs in that folder when pages are requested. Nothing in the chain pointed to malicious activity.',
        },
        {
          label: 'The outcome',
          text: 'I closed the alert as a false positive, based on the process evidence rather than the model score.',
        },
      ],
    },
  },
  {
    id: 'case-missing-mail',
    kind: 'Email investigation · Microsoft 365',
    title: 'Bank security codes that "never arrived"',
    summary:
      "A client said a bank's security-code emails weren't reaching two mailboxes. The logs showed they had been delivered, then deleted.",
    tools: 'Exchange Online · Message Trace · Mailbox audit logs · Perception Point',
    writeup: {
      id: 'writeup-case-missing-mail',
      period: 'Case study',
      title: 'Bank security codes that "never arrived"',
      subtitle: 'Email investigation',
      description: 'How I traced "missing" emails to activity that happened after they were delivered.',
      flow: {
        title: 'How it unfolded',
        steps: [
          'Bank emails reported missing',
          'Message Trace: delivered',
          'Email gateway: classified clean',
          'Found in Deleted Items',
          'Five moved there within about three minutes, from one Outlook on the web session',
        ],
      },
      sections: [
        {
          label: 'The report',
          text: 'A client reported that security-code emails from their bank were missing from two mailboxes.',
        },
        {
          label: 'Ruling out delivery',
          text: 'Message Trace in Exchange Online showed the messages had been delivered. The email security gateway, Perception Point, had classified them as clean, and I checked the mail routing and connectors as well.',
        },
        {
          label: 'Finding the emails',
          text: 'The messages were in Deleted Items. Mailbox audit logs showed **five** of them moved from the Inbox to Deleted Items within about three minutes, all from the same signed-in session in Outlook on the web.',
        },
        {
          label: 'The outcome',
          text: 'That turned the question from "why is email not being delivered" into "what deleted these messages after delivery", which is a different investigation.',
        },
      ],
    },
  },
  {
    id: 'case-usb',
    kind: 'Malware analysis · Endpoint',
    title: 'Unpacking a malicious USB drive',
    summary:
      'A suspicious USB drive carried a script chain that tried to drop a DLL. Elastic blocked it, and I got the payload out for analysis when the usual route failed.',
    tools: 'Elastic Defend · Elastic Fleet · Isolated endpoint',
    writeup: {
      id: 'writeup-case-usb',
      period: 'Case study',
      title: 'Unpacking a malicious USB drive',
      subtitle: 'Malware analysis',
      description: 'How I examined a suspicious USB drive safely and recovered its payload.',
      flow: {
        title: 'The chain',
        steps: [
          'VBScript on the USB drive',
          'Batch file',
          'Attempted DLL drop',
          'Blocked by Elastic',
          'Payload recovered as base64 for analysis',
        ],
      },
      sections: [
        {
          label: 'The situation',
          text: 'A USB drive suspected of carrying malware needed to be examined. I worked on an isolated endpoint so nothing could spread.',
        },
        {
          label: 'The chain',
          text: 'I reconstructed what the drive did: a VBScript launched a batch file, which then tried to drop a DLL. Elastic blocked the DLL drop.',
        },
        {
          label: 'Getting the sample out',
          text: "Elastic's Fleet Server failed, so I couldn't retrieve the file the usual way. I encoded the payload as base64 text and moved it out through Zoho WorkDrive so it could be analyzed.",
        },
      ],
    },
  },
  {
    id: 'case-device-code',
    kind: 'Phishing analysis · Sandbox',
    title: 'A phishing link that asked for a device code',
    summary:
      'A suspicious link turned out to be an adversary-in-the-middle device code phishing chain running through Cloudflare Workers.',
    tools: 'Elastic (KQL) · ANY.RUN · Microsoft Entra ID sign-in logs',
    writeup: {
      id: 'writeup-case-device-code',
      period: 'Case study',
      title: 'A phishing link that asked for a device code',
      subtitle: 'Phishing analysis',
      description: 'How I worked out what a suspicious link really did, then checked whether it had worked.',
      flow: {
        title: 'How it unfolded',
        steps: [
          'Suspicious link reported',
          'Related activity searched in Elastic (KQL)',
          'Link detonated in an ANY.RUN sandbox',
          'Device code phishing chain on Cloudflare Workers',
          'Entra ID sign-in logs checked',
        ],
      },
      sections: [
        {
          label: 'Triage',
          text: 'A suspicious link came in for analysis. I started by searching Elastic with KQL for related activity.',
        },
        {
          label: 'The sandbox',
          text: 'I ran the link in an ANY.RUN sandbox. It revealed an adversary-in-the-middle device code phishing chain running through Cloudflare Workers. Device code phishing gets a victim to enter a code on a real Microsoft sign-in page, which signs the attacker in to their account.',
        },
        {
          label: 'Follow-up',
          text: 'I then checked the Microsoft Entra ID sign-in logs for signs that anyone had completed the flow.',
        },
      ],
    },
  },
];

export const skills: SkillGroup[] = [
  {
    id: 'secops',
    label: 'Security operations',
    value: 'Elastic Security (SIEM and EDR), Incident response, Alert triage and triage automation, Phishing analysis with Perception Point, Dark web and leaked credential monitoring with NordStellar, IOC hunting, OSINT',
  },
  {
    id: 'detection',
    label: 'Threat detection',
    value: 'MITRE ATT&CK mapping, TTP analysis, Sysmon, Osquery, Anomaly detection, Cyber Kill Chain',
  },
  {
    id: 'infra',
    label: 'Infrastructure and admin',
    value: 'Microsoft 365 Defender and Admin via Pax8, Action1 and Datto RMM, Zoho Desk, SonicWall and WatchGuard firewall & VPN, RDP/SSH forensics, VMware ESXi, Windows and Linux',
  },
  {
    id: 'data',
    label: 'Data and programming',
    value: 'Python (Pandas, NumPy, OOP), Elastic ES|QL and KQL, REST APIs (GitLab, Slack, VirusTotal), Bash, SQL, Regex, Jupyter, Matplotlib',
  },
  {
    id: 'web',
    label: 'Web design and development',
    value: 'Responsive and accessible web design (WCAG 2.2), AI-assisted development (React, TypeScript), UX and growth audits, Landing pages and interactive product demos',
  },
];

// Named for what each credential actually is: an exam-based certification,
// a multi-course professional certificate, or a course certificate.
export const certifications: Certification[] = [
  {
    id: 'google-cyber',
    name: 'Google Cybersecurity Professional Certificate',
    issuer: 'Google',
    kind: 'Professional certificate',
  },
  { id: 'security-plus', name: 'CompTIA Security+', issuer: 'CompTIA', kind: 'Certification exam', note: 'In progress' },
  {
    id: 'blue-team',
    name: 'Blue Team Junior Analyst (BTJA)',
    issuer: 'Security Blue Team',
    kind: 'Training pathway certificate',
  },
  {
    id: 'ibm-intro',
    name: 'Introduction to Cybersecurity Essentials',
    issuer: 'IBM',
    kind: 'Course certificate',
  },
  {
    id: 'watchguard',
    name: 'Identity Security Sales Certification',
    issuer: 'WatchGuard',
    kind: 'Sales certification',
    note: 'Valid through Jul 2027',
  },
];

export interface Repo {
  name: string;
  /** Repository slug on github.com/muhammad1502. */
  slug: string;
  description: string;
  tech: string;
}

// Public repositories only, each description restating its README. Private repos are left out.
export const repoGroups: { id: string; label: string; repos: Repo[] }[] = [
  {
    id: 'own',
    label: 'Own projects',
    repos: [
      {
        name: 'Hunt Library',
        slug: 'hunt-library',
        description:
          'Threat-hunt packs for attacks in the news, each with ES|QL and KQL hunts, Sigma rules, sourced indicators, triage steps and hardening.',
        tech: 'ES|QL, KQL, Sigma, Python',
      },
      {
        name: 'GitLab Triage Accelerator',
        slug: 'gitlab-automator',
        description: 'Browser extension that comments, labels, assigns and closes a GitLab issue in one click or keyboard shortcut.',
        tech: 'JavaScript, Manifest V3',
      },
      {
        name: 'VT Checker for Android',
        slug: 'vt-checker-android',
        description:
          'Adds Check on VirusTotal to the text-selection menu and Share sheet, and points out common scam-link tricks before you check.',
        tech: 'Kotlin, Android',
      },
      {
        name: 'VT Extension',
        slug: 'vt-extension',
        description: 'Right-click a selected IP address, URL, hash or domain to look it up on VirusTotal.',
        tech: 'JavaScript, Manifest V3',
      },
      {
        name: 'Plainframe',
        slug: 'plainframe',
        description:
          'Removes location, camera, AI generation and Content Credentials metadata from photos and videos on your own device. Nothing is uploaded.',
        tech: 'JavaScript, Android',
      },
      {
        name: 'Decant',
        slug: 'decant',
        description:
          'Converts documents, images, video, audio, spreadsheets, archives and fonts in the browser, without uploading the files.',
        tech: 'TypeScript, Android',
      },
      {
        name: 'engineering-kit',
        slug: 'engineering-kit',
        description:
          'A decision log, risk register and project charter, with a checker that fails the build when they stop being true.',
        tech: 'Python',
      },
      {
        name: 'apple-web-design',
        slug: 'apple-web-design',
        description: 'The design system, starter site and test suite this site is built on, packaged as a Claude skill.',
        tech: 'React, TypeScript, Playwright',
      },
      {
        name: 'Portfolio',
        slug: 'portfolio',
        description: 'The source of this site.',
        tech: 'React, TypeScript, Vite',
      },
      {
        name: 'Icon Atelier',
        slug: 'icon-atelier-app',
        description: 'Android app that makes an icon set from the apps on your phone, then builds and installs it as an icon pack.',
        tech: 'Kotlin, Android',
      },
      {
        name: 'S25 Launcher',
        slug: 's25-launcher',
        description: 'A personal home screen for the Galaxy S25 Ultra with an iOS-inspired look, folders, widgets and search.',
        tech: 'Kotlin, Android',
      },
      {
        name: 'FocusBlocker',
        slug: 'FocusBlocker',
        description: 'Blocks notifications from chosen Android apps and restores the missed ones when blocking is turned off.',
        tech: 'Kotlin, Android',
      },
      {
        name: 'Link Opener Pro',
        slug: 'link-opener',
        description: 'Chrome extension that opens every link on a page matching your saved phrases in background tabs.',
        tech: 'JavaScript, Manifest V3',
      },
      {
        name: 'LeadMiner CRM',
        slug: 'lead_miner',
        description: 'Collects business listings from Google Maps into a local lead database with a web dashboard.',
        tech: 'Python, React, SQLite',
      },
      {
        name: 'QuackWash',
        slug: 'QuackWashProject',
        description: 'An early landing page for a home-cleaning booking service.',
        tech: 'Next.js',
      },
      {
        name: 'fcc-javascript',
        slug: 'fcc-javascript',
        description: 'A first JavaScript practice file.',
        tech: 'JavaScript',
      },
    ],
  },
  {
    id: 'university',
    label: 'University',
    repos: [
      {
        name: 'Islamabad Road Safety Atlas',
        slug: 'Islamabad-Road-Safety-Atlas',
        description:
          'Final project with two classmates: crash hotspots, ranked high-risk road sections and spatial query tools for Islamabad.',
        tech: 'PostGIS, Flask, MapLibre GL JS',
      },
      {
        name: 'Kohat Banks and ATMs',
        slug: 'Kohat-Banks-ATMs-Web-GIS',
        description: 'Midterm project: bank branches and ATMs in Kohat District, with tehsil lookup and nearest-point search.',
        tech: 'PostGIS, Express, Leaflet',
      },
      {
        name: 'Deosai vegetation map',
        slug: 'Deosai-Vegetation-Web-GIS-Lab-Assignment-4',
        description: 'Lab 4: where vegetation grew in Deosai National Park in summer 2026, from Sentinel-2 NDVI.',
        tech: 'Google Earth Engine, ArcGIS',
      },
      {
        name: 'E-11 Health Facilities',
        slug: 'webgis-assignment-3',
        description: 'Assignment 3: hospitals and diagnostic laboratories in sector E-11, Islamabad.',
        tech: 'PostGIS, Express, Leaflet',
      },
      {
        name: 'Islamabad Weather Map',
        slug: 'Islamabad-Weather-Web-GIS-Lab-Assignment-3',
        description: 'Lab 3: current weather at three places in Islamabad from the Open-Meteo API.',
        tech: 'MapLibre GL JS',
      },
      {
        name: 'Islamabad Parks',
        slug: 'Islamabad-Parks-Web-GIS-Lab-Assignment-2',
        description: 'Lab 2: a database-driven map of 28 park facilities in Islamabad, with sign-in editing.',
        tech: 'PostGIS, Express, Leaflet',
      },
      {
        name: 'Pakistan Atlas',
        slug: 'Pakistan-Interactive-Web-GIS-Lab-Assignment-1',
        description: 'Lab 1: an interactive map of 20 cities and 20 weather stations in Pakistan.',
        tech: 'Leaflet',
      },
    ],
  },
];
