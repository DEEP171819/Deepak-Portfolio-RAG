import ChatWidget from "@/components/ChatWidget";
import NavTalkButton from "@/components/NavTalkButton";

// Everything shown on this page comes from the audited CV/project facts in
// knowledge/. Do not add details here that are not verified there.
// Design concept: an original "developer record" - a newspaper/case-file
// framing for Deepak's own work, not a copy of any reference site's text.

const edition = new Date()
  .toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })
  .toUpperCase();

const buildList = ["Web Applications", "AI-Powered Apps", "REST APIs", "RAG Systems", "CI/CD"];

const skills = [
  { group: "Frontend", items: ["React", "JavaScript"] },
  { group: "Backend", items: ["Node.js", "Express.js", "FastAPI", "REST APIs"] },
  { group: "Database", items: ["MongoDB", "ChromaDB"] },
  { group: "RAG / AI", items: ["Python", "LangChain", "Ollama", "Gemini API", "NLP", "TF-IDF"] },
  { group: "Programming", items: ["Java", "Python", "JavaScript"] },
  { group: "Deployment", items: ["Jenkins", "Docker", "Kubernetes", "CI/CD"] },
];

const cases: {
  exhibit: string;
  name: string;
  kind: string;
  description: string;
  tech: string[];
  links: { label: string; href: string }[];
}[] = [
  {
    "exhibit": "Exhibit A",
    "name": "ChatWithPDF",
    "kind": "Local PDF Question-Answering System",
    "description": "A local retrieval-augmented generation system for asking questions about PDF documents using a local language model.",
    "tech": [
      "Python",
      "LangChain",
      "Ollama",
      "Phi-3",
      "ChromaDB"
    ],
    "links": [
      {
        "label": "GitHub",
        "href": "https://github.com/DEEP171819/ChatWithPDF"
      }
    ]
  },
  {
    "exhibit": "Exhibit B",
    "name": "DeployFlow",
    "kind": "DevOps and CI/CD",
    "description": "A project focused on automated build and deployment workflows.",
    "tech": [
      "Jenkins",
      "Docker",
      "Kubernetes",
      "CI/CD"
    ],
    "links": [
      {
        "label": "GitHub",
        "href": "https://github.com/DEEP171819/DeployFlow"
      }
    ]
  },
  {
    "exhibit": "Exhibit C",
    "name": "Hiring Lens",
    "kind": "ML Resume Ranking System",
    "description": "A machine-learning based resume ranking system for candidate screening.",
    "tech": [
      "React",
      "FastAPI",
      "Python",
      "NLP",
      "TF-IDF"
    ],
    "links": [
      {
        "label": "GitHub",
        "href": "https://github.com/DEEP171819/Hiring-Lens"
      }
    ]
  },
  {
    "exhibit": "Exhibit D",
    "name": "Resumely-ATS",
    "kind": "AI-Powered Applicant Tracking System",
    "description": "A recruitment platform combining applicant tracking, a job board and Gemini-powered resume analysis, developed during the MyAnatomy workshop on 19–21 November 2026.",
    "tech": [
      "Node.js",
      "Express.js",
      "MongoDB Atlas",
      "Mongoose",
      "Gemini API",
      "Cloudinary",
      "REST APIs"
    ],
    "links": [
      {
        "label": "GitHub",
        "href": "https://github.com/DEEP171819/Resumely-ATS"
      }
    ]
  }
];

const experienceBullets = ["Completed the GLA University JOVAC program delivered by Technical Guftgu.", "Practiced Git, GitHub, Nginx and AWS EC2.", "Deployed a Word Count Analyzer application."];

const certifications = [
  {
    "name": "Chatbot or Smart Assistant Development",
    "issuer": "Cisco ThingQbator MNNIT",
    "date": "January 2024",
    "credential": ""
  },
  {
    "name": "SQL for Data Analysis",
    "issuer": "Simplilearn",
    "date": "September 2026",
    "credential": "10748776"
  },
  {
    "name": "Technical Guftgu Certified DevOps",
    "issuer": "Technical Guftgu",
    "date": "July 2025",
    "credential": "TG/2025/JOVAC/042"
  },
  {
    "name": "NPTEL Academic Certification",
    "issuer": "IIT Kharagpur",
    "date": "Date not specified",
    "credential": ""
  }
];

// The phone number on the CV is intentionally not shown on the public site.
const contactLinks = [
  { label: "Direct Line", text: "deepaksingh97813@gmail.com", href: "mailto:deepaksingh97813@gmail.com" },
  { label: "GitHub", text: "github.com/DEEP171819", href: "https://github.com/DEEP171819" },
  {
    label: "LinkedIn",
    text: "linkedin.com/in/deepaksingh2005",
    href: "https://www.linkedin.com/in/deepaksingh2005",
  },
];

export default function Home() {
  return (
    <>
      <div className="masthead">
        <div className="shell-inner masthead-top">
          <h1 className="masthead-title">Deepak Singh</h1>
        </div>
        
      </div>

      <header className="site-header">
        <div className="shell-inner header-inner">
          <div className="header-top-row">
            <a href="#top" className="brand">
              Deepak Singh
            </a>
            <NavTalkButton />
          </div>
          <nav aria-label="Sections">
            <ul className="nav-list">
              <li><a href="#work">Work</a></li>
              <li><a href="#stack">Stack</a></li>
              <li><a href="#experience">Experience</a></li>
              <li><a href="#certifications">Certifications</a></li>
              <li><a href="#contact">Contact</a></li>
            </ul>
          </nav>
        </div>
      </header>

      <main id="top" className="shell">
        <section className="shell-inner front-page">
          <div className="front-page-main">
            <p className="front-page-case">
              Front Page &middot; <span className="accent">Case No. 001</span>
            </p>
            <h2 className="front-page-name">Full Stack AI Engineer Turning Ideas Into Digital Products</h2>
            <p className="front-page-subhead">The personal record of a Full Stack AI Engineer</p>
            <p className="front-page-headline">
              &ldquo;Building things from interface to database.&rdquo;
            </p>
            <p className="front-page-role">
              <strong>Full Stack AI Engineer</strong>
              <br />
              <span>GLA University &middot; B.Tech Computer Science</span>
            </p>
            <div className="front-page-actions">
              <a href="#work">Read the work &rarr;</a>
              <a href="#contact">Get in touch &rarr;</a>
              <a href="/DeepakSingh_GLAU_CS(Resume).pdf" download>Download resume &rarr;</a>
            </div>
          </div>

          <div className="the-desk">
            <p className="the-desk-title">The Desk</p>
            <div className="meta-block">
              <span className="kicker">Role</span>
              <span className="meta-block-value">Full Stack AI Engineer</span>
            </div>
            <div className="meta-block the-desk-focus">
              <span className="kicker">Focus</span>
              <ul>
                <li>Web Applications</li>
                <li>DevOps / CI/CD</li>
                <li>REST APIs</li>
                <li>AI / RAG</li>
              </ul>
            </div>
            <div className="meta-block">
              <span className="kicker">Current</span>
              <span className="meta-block-value">GLA University</span>
            </div>
          </div>
        </section>

        <section id="about" className="shell-inner section">
          <div className="section-head">
            <p className="section-eyebrow">Notes</p>
            <h2 className="section-title">What I Build</h2>
          </div>
          <p className="about-editorial">
            Full Stack AI Developer with hands-on experience building and deploying <span className="pull">AI-powered applications, intelligent backend systems, and scalable web platforms</span>.
            He has built a local <span className="pull">retrieval-augmented generation (RAG) system</span> for document intelligence,
            an AI-powered applicant tracking and recruitment platform, an NLP-based resume ranking engine,
            and an automated <span className="pull">CI/CD deployment pipeline</span> using Jenkins, Docker, and Kubernetes.
            His projects go beyond frontend demos — integrating <span className="pull">real backends, persistent databases, AI models, and automated deployment workflows</span> to solve practical problems.
          </p>
          <ul className="build-list">
            {buildList.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section id="work" className="shell-inner section">
          <div className="section-head">
            <p className="section-eyebrow">The Case Files</p>
            <h2 className="section-title">Selected Projects</h2>
            <p className="section-dek">Four entries currently on record.</p>
          </div>
          {cases.map((item, i) => (
            <article key={item.name} className="case">
              <div className="case-head">
                <span className="case-exhibit">{item.exhibit}</span>
                <span className="case-number">{String(i + 1).padStart(2, "0")} / {String(cases.length).padStart(2, "0")}</span>
              </div>
              <h3 className="case-title">{item.name}</h3>
              <p className="case-kind">{item.kind}</p>
              <p className="case-desc">{item.description}</p>
              <div className="case-grid">
                <div className="case-field">
                  <span className="kicker">Technology</span>
                  <div className="case-tech" style={{ marginTop: "0.5rem" }}>
                    {item.tech.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </div>
                </div>
                <div className="case-field">
                  <span className="kicker">Source</span>
                  <p className="case-status-value" style={{ marginTop: "0.5rem" }}>
                    {item.links.length > 0 ? "On record" : "Not published"}
                  </p>
                </div>
                {item.links.length > 0 && (
                  <div className="case-actions">
                    {item.links.map((link) => (
                      <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
                        Open Case ({link.label}) &rarr;
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))}
        </section>

        <section id="stack" className="shell-inner section">
          <div className="section-head">
            <p className="section-eyebrow">The Lab Report</p>
            <h2 className="section-title">Tools &amp; Technologies</h2>
            <p className="section-dek">Found in the current record.</p>
          </div>
          <div className="lab-table">
            {skills.map((skill) => (
              <div key={skill.group} className="lab-row">
                <span className="kicker">{skill.group}</span>
                <ul>
                  {skill.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section id="experience" className="shell-inner section">
          <div className="section-head">
            <p className="section-eyebrow">The Career Ledger</p>
            <h2 className="section-title">On the Record</h2>
          </div>
          <div className="ledger-row">
            <span className="ledger-dates">June 2025 &mdash; July 2025</span>
            <div className="ledger-body">
              <h3 className="ledger-role">DevOps Trainee</h3>
              <p className="ledger-org">Training</p>
              <ul className="ledger-bullets">
                {experienceBullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="ledger-row" id="education">
            <span className="ledger-dates">2023 &mdash; 2027</span>
            <div className="ledger-body">
              <h3 className="ledger-role">GLA University</h3>
              <p className="ledger-org">B.Tech. in Computer Science and Engineering · CPI: 8.02/10</p>
            </div>
          </div>
        </section>

        <section id="certifications" className="shell-inner section">
          <div className="section-head">
            <p className="section-eyebrow">Credentials on File</p>
            <h2 className="section-title">Certifications</h2>
          </div>
          {certifications.map((cert) => (
            <div className="ledger-row" key={cert.name}>
              <span className="ledger-dates">{cert.date}</span>
              <div className="ledger-body">
                <h3 className="ledger-role">{cert.name}</h3>
                <p className="ledger-org">{cert.issuer}</p>
                {cert.credential && <p>Credential ID: {cert.credential}</p>}
              </div>
            </div>
          ))}
        </section>

        <section id="contact" className="shell-inner section">
          <div className="section-head">
            <p className="section-eyebrow">The Letters Desk</p>
          </div>
          <h2 className="contact-headline">The desk is open.</h2>
          <p className="contact-prompt">
            Have a project in mind, a role to discuss, or a technical question? Send word through
            any of the lines below.
          </p>
          <div className="contact-grid">
            {contactLinks.map((link) => (
              <a key={link.href} className="contact-row" href={link.href} target="_blank" rel="noopener noreferrer">
                <span className="kicker">{link.label}</span>
                <span className="contact-row-value">{link.text}</span>
                <span className="contact-arrow" aria-hidden="true">&rarr;</span>
              </a>
            ))}
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="shell-inner">
          <p className="footer-masthead">Deepak Singh</p>
          <p className="footer-role">Full Stack AI Engineer</p>
          <div className="footer-grid">
            <div className="footer-links">
              <a href="#work">Work</a>
              <a href="#stack">Stack</a>
              <a href="#contact">Contact</a>
            </div>
            <div className="footer-links">
              <span className="kicker" style={{ marginBottom: "0.3rem" }}>Wire</span>
              <a href="https://github.com/DEEP171819" target="_blank" rel="noopener noreferrer">GitHub</a>
              <a href="https://www.linkedin.com/in/deepaksingh2005" target="_blank" rel="noopener noreferrer">LinkedIn</a>
            </div>
          </div>
          <p className="footer-copyright">&copy; 2026 Deepak Singh</p>
        </div>
      </footer>

      <ChatWidget />
    </>
  );
}
