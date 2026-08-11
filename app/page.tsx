"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  initialLeads,
  starterProfile,
  type CompanyProfile,
  type CompanyRecord,
  type Lead,
  type WorkspaceSnapshot,
} from "../lib/workspace";
import { companyExportJson, leadsExportCsv } from "../lib/workspace-export";

type Section = "admin" | "demo" | "leads";

const fallbackCompany: CompanyRecord = {
  key: "company-harbour-pine",
  profile: starterProfile,
  published: starterProfile,
  isLive: true,
  leadCount: initialLeads.length,
  updatedAt: new Date(0).toISOString(),
  publishedAt: null,
};

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className={compact ? "brand-mark compact" : "brand-mark"} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

export default function Home() {
  const [section, setSection] = useState<Section>("admin");
  const [companies, setCompanies] = useState<CompanyRecord[]>([fallbackCompany]);
  const [activeKey, setActiveKey] = useState(fallbackCompany.key);
  const [draft, setDraft] = useState<CompanyProfile>(starterProfile);
  const [published, setPublished] = useState<CompanyProfile>(starterProfile);
  const [isLive, setIsLive] = useState(true);
  const [imported, setImported] = useState(false);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [leads, setLeads] = useState<Lead[]>(initialLeads);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(initialLeads[0]);
  const [chatOpen, setChatOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);

  const hasChanges = JSON.stringify(draft) !== JSON.stringify(published);
  const savedProfile = companies.find((company) => company.key === activeKey)?.profile ?? starterProfile;
  const isDirty = JSON.stringify(draft) !== JSON.stringify(savedProfile);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      if (params.get("view") === "demo" || params.get("view") === "leads") setSection(params.get("view") as Section);
      void loadWorkspace(params.get("company") ?? undefined);
    }, 0);
    return () => window.clearTimeout(timer);
    // The first load intentionally uses the company and view from the incoming URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function goTo(next: Section) {
    setSection(next);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams();
      params.set("company", published.id);
      if (next !== "admin") params.set("view", next);
      window.history.replaceState({}, "", `${window.location.pathname}?${params.toString()}`);
    }
  }

  function applySnapshot(snapshot: WorkspaceSnapshot) {
    setCompanies(snapshot.companies);
    setActiveKey(snapshot.company.key);
    setDraft(snapshot.company.profile);
    setPublished(snapshot.company.published);
    setIsLive(snapshot.company.isLive);
    setLeads(snapshot.leads);
    setSelectedLead(snapshot.leads[0] ?? null);
    setImported(false);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      params.set("company", snapshot.company.profile.id);
      window.history.replaceState({}, "", `${window.location.pathname}?${params.toString()}`);
    }
  }

  async function loadWorkspace(company?: string) {
    setBusy(true);
    try {
      const suffix = company ? `?company=${encodeURIComponent(company)}` : "";
      const response = await fetch(`/api/workspace${suffix}`, { cache: "no-store" });
      const data = (await response.json()) as WorkspaceSnapshot & { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Unable to load the demo workspace.");
      applySnapshot(data);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Unable to load the demo workspace.");
    } finally {
      setBusy(false);
    }
  }

  async function workspaceAction(
    action: "create" | "save" | "publish" | "duplicate" | "delete" | "reset" | "add-lead",
    payload: { profile?: CompanyProfile; lead?: Lead } = {},
  ) {
    const response = await fetch("/api/workspace", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, key: activeKey, ...payload }),
    });
    const data = (await response.json()) as WorkspaceSnapshot & { error?: string };
    if (!response.ok) throw new Error(data.error ?? "The workspace could not be updated.");
    applySnapshot(data);
    return data;
  }

  async function runAction(
    action: "create" | "save" | "publish" | "duplicate" | "delete" | "reset",
    successMessage: string,
  ) {
    setBusy(true);
    try {
      await workspaceAction(action, action === "save" || action === "publish" ? { profile: draft } : {});
      setToast(successMessage);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "The workspace could not be updated.");
    } finally {
      setBusy(false);
    }
  }

  async function selectCompany(key: string) {
    if (key === activeKey) return;
    if (isDirty && !window.confirm("Discard the unsaved edits and switch company?")) return;
    await loadWorkspace(key);
  }

  function updateProfile<K extends keyof CompanyProfile>(key: K, value: CompanyProfile[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function updateService(index: number, value: string) {
    setDraft((current) => ({
      ...current,
      services: current.services.map((service, serviceIndex) =>
        serviceIndex === index ? value : service,
      ),
    }));
  }

  function importCompany() {
    setImported(true);
    setToast("Company details imported into a new draft");
  }

  function launchCompany() {
    void runAction("publish", hasChanges ? "Live demo updated everywhere" : "Demo is live and ready to share");
  }

  function saveCompany() {
    void runAction("save", "Company draft saved securely");
  }

  function createCompany() {
    void runAction("create", "New company profile created");
  }

  function duplicateCompany() {
    void runAction("duplicate", "Company and sample leads duplicated");
  }

  function deleteCompany() {
    if (!window.confirm(`Delete ${draft.name} and its ${leads.length} sample leads? This cannot be undone.`)) return;
    void runAction("delete", "Company profile deleted");
  }

  function resetCompany() {
    if (!window.confirm(`Reset ${draft.name} to its original profile and sample leads?`)) return;
    void runAction("reset", "Company demo reset to its original sample state");
  }

  async function copyDemoLink() {
    const link = `${window.location.origin}${window.location.pathname}?company=${published.id}&view=demo`;
    try {
      await navigator.clipboard.writeText(link);
      setToast("Private demo link copied");
    } catch {
      setToast("Demo link is ready in the address bar");
    }
  }

  function addLead(lead: Lead) {
    const previousLeads = leads;
    const previousSelectedLead = selectedLead;
    setLeads((current) => [lead, ...current.filter((item) => item.id !== lead.id)]);
    setSelectedLead(lead);
    void workspaceAction("add-lead", { lead }).then(
      () => setToast("Sample lead saved to this company"),
      (error: unknown) => {
        setLeads(previousLeads);
        setSelectedLead(previousSelectedLead);
        setToast(error instanceof Error ? error.message : "The sample lead could not be saved.");
      },
    );
  }

  function download(filename: string, content: string, type: string) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function exportCompany() {
    download(
      `${draft.id}-switchboard-demo.json`,
      companyExportJson(draft, published, leads),
      "application/json",
    );
    setToast("Company profile and sample leads exported");
  }

  function exportLeads() {
    download(`${draft.id}-sample-leads.csv`, leadsExportCsv(leads), "text/csv;charset=utf-8");
    setToast("Sample lead report exported");
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <button className="product-brand" onClick={() => goTo("admin")} aria-label="Switchboard home">
          <BrandMark />
          <span>switchboard</span>
        </button>

        <nav className="side-nav" aria-label="Main navigation">
          <span className="nav-label">Workspace</span>
          <button className={section === "admin" ? "active" : ""} onClick={() => goTo("admin")}>
            <span className="nav-icon">⌂</span> Company setup
          </button>
          <button className={section === "demo" ? "active" : ""} onClick={() => goTo("demo")}>
            <span className="nav-icon">↗</span> Live demo
          </button>
          <button className={section === "leads" ? "active" : ""} onClick={() => goTo("leads")}>
            <span className="nav-icon">◎</span> Lead inbox
            <span className="nav-count">{leads.length}</span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="workspace-card">
            <span className="workspace-logo">T</span>
            <div>
              <strong>Travis demos</strong>
              <small>NSW workspace</small>
            </div>
            <span className="chevron">⌄</span>
          </div>
          <p><span className="pulse-dot" /> All systems ready</p>
        </div>
      </aside>

      <section className="main-area">
        {section === "admin" && (
          <AdminView
            draft={draft}
            published={published}
            isLive={isLive}
            imported={imported}
            hasChanges={hasChanges}
            isDirty={isDirty}
            companies={companies}
            activeKey={activeKey}
            busy={busy}
            updateProfile={updateProfile}
            updateService={updateService}
            importCompany={importCompany}
            launchCompany={launchCompany}
            saveCompany={saveCompany}
            createCompany={createCompany}
            selectCompany={selectCompany}
            duplicateCompany={duplicateCompany}
            deleteCompany={deleteCompany}
            resetCompany={resetCompany}
            exportCompany={exportCompany}
            copyDemoLink={copyDemoLink}
            openDemo={() => goTo("demo")}
          />
        )}
        {section === "demo" && (
          <DemoSite
            company={published}
            isLive={isLive}
            openAdmin={() => goTo("admin")}
            openChat={() => setChatOpen(true)}
            openVoice={() => setVoiceOpen(true)}
          />
        )}
        {section === "leads" && (
          <LeadInbox leads={leads} selected={selectedLead} setSelected={setSelectedLead} exportLeads={exportLeads} />
        )}
      </section>

      {chatOpen && (
        <ChatPanel
          company={published}
          close={() => setChatOpen(false)}
          addLead={addLead}
          viewLead={() => {
            setChatOpen(false);
            goTo("leads");
          }}
        />
      )}
      {voiceOpen && <VoicePanel company={published} close={() => setVoiceOpen(false)} />}
      {toast && <div className="toast" role="status"><span>✓</span>{toast}</div>}
    </main>
  );
}

type AdminProps = {
  draft: CompanyProfile;
  published: CompanyProfile;
  isLive: boolean;
  imported: boolean;
  hasChanges: boolean;
  isDirty: boolean;
  companies: CompanyRecord[];
  activeKey: string;
  busy: boolean;
  updateProfile: <K extends keyof CompanyProfile>(key: K, value: CompanyProfile[K]) => void;
  updateService: (index: number, value: string) => void;
  importCompany: () => void;
  launchCompany: () => void;
  saveCompany: () => void;
  createCompany: () => void;
  selectCompany: (key: string) => void;
  duplicateCompany: () => void;
  deleteCompany: () => void;
  resetCompany: () => void;
  exportCompany: () => void;
  copyDemoLink: () => void;
  openDemo: () => void;
};

function AdminView({
  draft,
  published,
  isLive,
  imported,
  hasChanges,
  isDirty,
  companies,
  activeKey,
  busy,
  updateProfile,
  updateService,
  importCompany,
  launchCompany,
  saveCompany,
  createCompany,
  selectCompany,
  duplicateCompany,
  deleteCompany,
  resetCompany,
  exportCompany,
  copyDemoLink,
  openDemo,
}: AdminProps) {
  return (
    <div className="admin-view">
      <header className="topbar">
        <div className="breadcrumbs"><span>Companies</span><b>/</b>{draft.name}</div>
        <div className="top-actions">
          <button className="icon-button" aria-label="Notifications">◔<i /></button>
          <span className="avatar">TR</span>
        </div>
      </header>

      <div className="content-wrap">
        <div className="page-heading">
          <div>
            <span className="eyebrow">Demo workspace</span>
            <h1>Make their demo feel real.</h1>
            <p>Import a business, tune the agent, then publish one consistent experience.</p>
          </div>
          <div className="heading-actions">
            <button className="button secondary" onClick={saveCompany} disabled={busy || !isDirty}>Save draft</button>
            <button className="button secondary" onClick={openDemo}>Preview live demo</button>
            <button className="button primary" onClick={launchCompany} disabled={busy}>
              <span className="button-spark">✦</span>{hasChanges ? "Update live demo" : "Launch demo"}
            </button>
          </div>
        </div>

        <section className="company-library" aria-label="Company profile controls">
          <label>
            <span>Active company</span>
            <select value={activeKey} onChange={(event) => void selectCompany(event.target.value)} disabled={busy}>
              {companies.map((company) => <option key={company.key} value={company.key}>{company.profile.name} ({company.leadCount} leads)</option>)}
            </select>
          </label>
          <div className="company-actions">
            <button onClick={createCompany} disabled={busy}>+ New profile</button>
            <button onClick={duplicateCompany} disabled={busy}>Duplicate</button>
            <button onClick={exportCompany}>Export</button>
            <button onClick={resetCompany} disabled={busy}>Reset</button>
            <button className="danger" onClick={deleteCompany} disabled={busy || companies.length === 1}>Delete</button>
          </div>
          <small>{busy ? "Saving workspace..." : "Private owner workspace - stored in managed D1"}</small>
        </section>

        <div className="status-strip">
          <div className="company-identity">
            <span className="company-monogram" style={{ background: draft.primaryColor }}>{draft.shortName}</span>
            <div><strong>{draft.name}</strong><small>demo.switchboard.au/{draft.id}</small></div>
          </div>
          <div className="status-metric"><small>Status</small><strong><span className="live-dot" />{isLive ? "Live" : "Draft"}</strong></div>
          <div className="status-metric"><small>Storage</small><strong>Managed D1</strong></div>
          <div className="status-metric"><small>Channels</small><div className="channel-list"><span>Chat</span><span>Voice</span><span>Web</span></div></div>
          <button className="copy-link" onClick={copyDemoLink}>Copy demo link <span>↗</span></button>
        </div>

        <div className="admin-grid">
          <div className="editor-column">
            <section className="panel import-panel">
              <div className="panel-title">
                <span className="step-number">01</span>
                <div><h2>Import their business</h2><p>We&apos;ll turn a public website into an editable company draft.</p></div>
              </div>
              <div className="url-import">
                <span className="url-icon">↗</span>
                <input aria-label="Company website URL" value={draft.sourceUrl} onChange={(event) => updateProfile("sourceUrl", event.target.value)} />
                <button onClick={importCompany}>{imported ? "Imported" : "Import details"}</button>
              </div>
              {imported && <div className="import-success"><span>✓</span><p><strong>12 details found</strong>Services, hours, service areas and FAQs are ready for review.</p><button>Review</button></div>}
            </section>

            <section className="panel">
              <div className="panel-title panel-title-row">
                <span className="step-number">02</span>
                <div><h2>Shape the experience</h2><p>These details power the website, chat, call flow and bookings.</p></div>
                <span className={hasChanges ? "draft-badge changed" : "draft-badge"}>{hasChanges ? "Unpublished changes" : "Live version"}</span>
              </div>

              <div className="form-section">
                <h3>Brand & website</h3>
                <div className="field-grid two">
                  <label><span>Company name</span><input value={draft.name} onChange={(event) => updateProfile("name", event.target.value)} /></label>
                  <label><span>Demo ID</span><div className="input-prefix"><b>/</b><input value={draft.id} onChange={(event) => updateProfile("id", event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} /></div></label>
                  <label className="full"><span>Website headline</span><input value={draft.headline} onChange={(event) => updateProfile("headline", event.target.value)} /></label>
                  <label className="full"><span>Supporting copy</span><textarea rows={2} value={draft.subheading} onChange={(event) => updateProfile("subheading", event.target.value)} /></label>
                  <label><span>Brand colour</span><div className="colour-input"><input type="color" value={draft.primaryColor} onChange={(event) => updateProfile("primaryColor", event.target.value)} /><input value={draft.primaryColor} onChange={(event) => updateProfile("primaryColor", event.target.value)} /></div></label>
                  <label><span>Phone display</span><input value={draft.phone} onChange={(event) => updateProfile("phone", event.target.value)} /></label>
                </div>
              </div>

              <div className="form-section">
                <h3>Services & fit rules</h3>
                <div className="field-grid two">
                  {draft.services.map((service, index) => (
                    <label key={index}><span>Service {index + 1}</span><input value={service} onChange={(event) => updateService(index, event.target.value)} /></label>
                  ))}
                  <label><span>Service area</span><input value={draft.serviceArea} onChange={(event) => updateProfile("serviceArea", event.target.value)} /></label>
                  <label className="full"><span>Opening hours</span><input value={draft.hours} onChange={(event) => updateProfile("hours", event.target.value)} /></label>
                </div>
                <div className="rules-row">
                  <span><i>✓</i> Confirm service match</span><span><i>✓</i> Check NSW suburb</span><span><i>✓</i> Detect urgent work</span><span><i>✓</i> Escalate uncertainty</span>
                </div>
              </div>

              <div className="form-section last">
                <h3>AI receptionist</h3>
                <label className="wide-label"><span>Opening greeting</span><textarea rows={3} value={draft.greeting} onChange={(event) => updateProfile("greeting", event.target.value)} /></label>
                <div className="agent-settings">
                  <div><span className="setting-icon">AU</span><p><strong>Friendly Australian</strong><small>Voice and language</small></p></div>
                  <div><span className="setting-icon">15</span><p><strong>15 minute slots</strong><small>Demo calendar</small></p></div>
                  <div><span className="setting-icon">AI</span><p><strong>Always discloses AI</strong><small>Call introduction</small></p></div>
                </div>
              </div>
            </section>
          </div>

          <aside className="preview-column">
            <div className="preview-header"><span>Live snapshot</span><button onClick={openDemo}>Open full preview ↗</button></div>
            <div className="browser-frame">
              <div className="browser-bar"><i /><i /><i /><span>demo.switchboard.au/{published.id}</span></div>
              <MiniWebsite company={published} />
            </div>
            <div className="propagation-card">
              <div className="propagation-top"><span className="prop-icon">↻</span><div><strong>One launch, every channel</strong><p>The published snapshot stays in sync.</p></div></div>
              <div className="propagation-flow">
                <span><i>W</i>Website</span><b>→</b><span><i>C</i>Chat</span><b>→</b><span><i>V</i>Voice</span><b>→</b><span><i>B</i>Booking</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function MiniWebsite({ company }: { company: CompanyProfile }) {
  return (
    <div className="mini-site" style={{ "--brand": company.primaryColor } as CSSProperties}>
      <div className="mini-nav"><strong><span>{company.shortName}</span>{company.name}</strong><div>Services&nbsp;&nbsp; About&nbsp;&nbsp; Contact</div><button>Book a plumber</button></div>
      <div className="mini-hero">
        <div><small><i /> LICENSED NSW PLUMBERS</small><h3>{company.headline}</h3><p>{company.subheading}</p><button>Get help now</button><button className="mini-ghost">Call {company.phone}</button></div>
        <div className="pipe-art"><span className="pipe-one" /><span className="pipe-two" /><span className="gauge"><i /></span><b>4.9<small>Google rating</small></b></div>
      </div>
      <div className="mini-service-row">{company.services.map((service, index) => <div key={service}><span>0{index + 1}</span><strong>{service}</strong><small>Fast, local help from a licensed professional.</small></div>)}</div>
      <div className="mini-chat"><span>✦</span><div><strong>Need a hand?</strong><small>Our AI receptionist is online</small></div><i /></div>
    </div>
  );
}

type DemoProps = {
  company: CompanyProfile;
  isLive: boolean;
  openAdmin: () => void;
  openChat: () => void;
  openVoice: () => void;
};

function DemoSite({ company, isLive, openAdmin, openChat, openVoice }: DemoProps) {
  return (
    <div className="demo-site" style={{ "--brand": company.primaryColor } as CSSProperties}>
      <div className="demo-ribbon">
        <div><BrandMark compact /><strong>Interactive client demo</strong><span><i />{isLive ? "Live snapshot" : "Draft"}</span></div>
        <div><button onClick={openAdmin}>← Back to admin</button><button className="ribbon-primary" onClick={openChat}>Try the AI receptionist</button></div>
      </div>
      <nav className="public-nav">
        <button className="public-logo"><span style={{ background: company.primaryColor }}>{company.shortName}</span><strong>{company.name}<small>LICENSED NSW PLUMBERS</small></strong></button>
        <div className="public-links"><a href="#services">Services</a><a href="#process">How we help</a><a href="#faq">FAQs</a><a href="#contact">Contact</a></div>
        <button className="phone-button" onClick={openVoice}><span>☎</span><small>24/7 AI RECEPTION</small><strong>{company.phone}</strong></button>
      </nav>

      <section className="public-hero">
        <div className="hero-copy">
          <span className="public-eyebrow"><i /> LOCALLY OWNED. PROPERLY LICENSED.</span>
          <h1>{company.headline}</h1>
          <p>{company.subheading}</p>
          <div className="hero-actions"><button onClick={openChat}>Tell us what&apos;s happening <span>→</span></button><button onClick={openVoice} className="outline">Preview an AI call</button></div>
          <div className="hero-proof"><span><strong>4.9</strong><small>★★★★★<br />143 local reviews</small></span><span><strong>60m</strong><small>Average emergency<br />response</small></span><span><strong>24/7</strong><small>AI reception<br />and triage</small></span></div>
        </div>
        <div className="hero-visual">
          <div className="visual-grid" />
          <div className="large-pipe horizontal" /><div className="large-pipe vertical" /><div className="large-joint" />
          <div className="water-drop" />
          <div className="availability-card"><span className="online-orb">✦</span><div><small>AI RECEPTIONIST</small><strong>Ready when you are</strong><p>Tell me what&apos;s wrong and I&apos;ll check if we&apos;re the right team.</p></div><button onClick={openChat}>Start a conversation →</button></div>
          <div className="licensed-stamp"><strong>NSW</strong><small>LICENSED<br />& INSURED</small></div>
        </div>
      </section>

      <section className="service-band" id="services">
        <div className="section-intro"><span>WHAT WE DO</span><h2>Right help. Right when<br />you need it.</h2><p>No jargon. No vague arrival windows. Just experienced plumbers and clear next steps.</p></div>
        <div className="public-services">
          {company.services.map((service, index) => (
            <article key={service}><span className="service-number">0{index + 1}</span><div className={`service-symbol symbol-${index + 1}`}><i /><b /></div><h3>{service}</h3><p>{index === 0 ? "Rapid support for leaks, bursts and urgent plumbing problems." : index === 1 ? "Find and clear stubborn blockages with the right equipment." : "Repairs, replacements and honest advice on the best system."}</p><button onClick={openChat}>Check if we can help →</button></article>
          ))}
        </div>
      </section>

      <section className="fit-section" id="process">
        <div className="fit-copy"><span className="public-eyebrow"><i /> A BETTER FIRST CONVERSATION</span><h2>We work out the fit<br />before wasting your time.</h2><p>Our AI receptionist asks a few practical questions, checks your suburb and service needs, then gives you the right next step.</p><button onClick={openChat}>Try the 60-second check <span>→</span></button></div>
        <div className="fit-steps">
          <div><span>1</span><p><strong>Describe the problem</strong><small>In your own words, any time of day.</small></p></div>
          <div><span>2</span><p><strong>We check the fit</strong><small>Service, suburb, urgency and availability.</small></p></div>
          <div><span>3</span><p><strong>Book or get a callback</strong><small>A suitable demo time, without the phone tag.</small></p></div>
          <div className="fit-result"><span>✓</span><p><small>LEAD FIT ASSESSMENT</small><strong>Strong fit</strong><b>Service + area confirmed</b></p><em>94</em></div>
        </div>
      </section>

      <section className="faq-section" id="faq">
        <div><span className="public-eyebrow"><i /> GOOD TO KNOW</span><h2>Straight answers.</h2></div>
        <div className="faq-list">
          <details open><summary>Which areas do you service?<span>−</span></summary><p>{company.serviceArea}. The receptionist will confirm your suburb before offering a booking.</p></details>
          <details><summary>Can I get help after hours?<span>+</span></summary><p>{company.hours}. Urgent work is triaged before an appointment is offered.</p></details>
          <details><summary>Is the receptionist a real person?<span>+</span></summary><p>It is an AI assistant and always introduces itself that way. A human can take over when needed.</p></details>
        </div>
      </section>

      <footer className="public-footer" id="contact"><div><span className="footer-logo" style={{ background: company.primaryColor }}>{company.shortName}</span><strong>{company.name}</strong></div><p>{company.serviceArea}<br />{company.email}</p><button onClick={openChat}>Book a demo appointment →</button><small>Proof-of-concept website • No real appointment will be created</small></footer>
      <button className="floating-chat" onClick={openChat}><span>✦</span><div><strong>Ask our AI receptionist</strong><small>Usually replies instantly</small></div><i /></button>
    </div>
  );
}

type ChatProps = {
  company: CompanyProfile;
  close: () => void;
  addLead: (lead: Lead) => void;
  viewLead: () => void;
};

function ChatPanel({ company, close, addLead, viewLead }: ChatProps) {
  const [step, setStep] = useState(0);
  const [messages, setMessages] = useState<Array<{ from: "agent" | "user"; text: string }>>([
    { from: "agent", text: `Hi, I'm ${company.name}'s AI receptionist. I can check whether we're the right team and help find a demo appointment. What can we help with?` },
  ]);
  const [answers, setAnswers] = useState({ request: "", suburb: "", urgency: "", name: "", phone: "" });
  const [booked, setBooked] = useState("");

  const options = useMemo(() => {
    if (step === 0) return company.services.concat("Something else");
    if (step === 1) return ["Parramatta", "Westmead", "Northmead", "Outside these areas"];
    if (step === 2) return ["Urgent — today", "This week", "Just researching"];
    if (step === 4) return ["Today, 2:30pm", "Tomorrow, 9:00am", "Thursday, 11:30am"];
    return [];
  }, [step, company.services]);

  function choose(value: string) {
    setMessages((current) => [...current, { from: "user", text: value }]);
    if (step === 0) {
      setAnswers((current) => ({ ...current, request: value }));
      setMessages((current) => [...current, { from: "agent", text: "Thanks. Which suburb is the property in?" }]);
      setStep(1);
    } else if (step === 1) {
      setAnswers((current) => ({ ...current, suburb: value }));
      setMessages((current) => [...current, { from: "agent", text: "And how soon do you need someone?" }]);
      setStep(2);
    } else if (step === 2) {
      setAnswers((current) => ({ ...current, urgency: value }));
      setMessages((current) => [...current, { from: "agent", text: "That looks like something the team can assess. Who should we make the demo booking for?" }]);
      setStep(3);
    } else if (step === 4) {
      finishBooking(value);
    }
  }

  function submitContact() {
    if (!answers.name.trim() || !answers.phone.trim()) return;
    setMessages((current) => [...current, { from: "user", text: `${answers.name} • ${answers.phone}` }, { from: "agent", text: "Great — this is a strong fit. Choose a demonstration appointment below." }]);
    setStep(4);
  }

  function finishBooking(time: string) {
    setBooked(time);
    setMessages((current) => [...current, { from: "agent", text: `Done — I've held ${time} in the demonstration calendar and prepared the lead summary.` }]);
    const isPossible = answers.request === "Something else" || answers.suburb === "Outside these areas";
    const lead: Lead = {
      id: "L-DEMO",
      name: answers.name,
      initials: answers.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
      request: answers.request,
      suburb: answers.suburb,
      fit: isPossible ? "Possible fit" : "Strong fit",
      score: isPossible ? 68 : 94,
      channel: "AI chat",
      time: "Just now",
      booking: time,
      summary: `${answers.request} enquiry in ${answers.suburb}. Customer needs help ${answers.urgency.toLowerCase()} and completed the AI fit assessment.`,
    };
    addLead(lead);
    setStep(5);
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && close()}>
      <section className="chat-panel" role="dialog" aria-modal="true" aria-label="AI receptionist chat">
        <header className="chat-header"><div className="agent-orb">✦<i /></div><div><strong>{company.name}</strong><span><i /> AI receptionist online</span></div><button onClick={close} aria-label="Close chat">×</button></header>
        <div className="chat-context"><span>DEMO MODE</span>No real appointment or message will be sent.</div>
        <div className="messages">
          {messages.map((message, index) => <div key={index} className={`message ${message.from}`}><span>{message.from === "agent" ? "✦" : "You"}</span><p>{message.text}</p></div>)}
          {step === 5 && <div className="fit-message"><span>✓</span><div><small>LEAD FIT ASSESSMENT</small><strong>{answers.suburb === "Outside these areas" || answers.request === "Something else" ? "Possible fit" : "Strong fit"}</strong><p>{booked} • Demo booking saved</p></div><b>{answers.suburb === "Outside these areas" || answers.request === "Something else" ? "68" : "94"}</b></div>}
        </div>
        <div className="chat-controls">
          {options.length > 0 && <div className="quick-options">{options.map((option) => <button key={option} onClick={() => choose(option)}>{option}<span>→</span></button>)}</div>}
          {step === 3 && <div className="contact-form"><label><span>Name</span><input autoFocus value={answers.name} onChange={(event) => setAnswers((current) => ({ ...current, name: event.target.value }))} placeholder="Alex Morgan" /></label><label><span>Mobile</span><input value={answers.phone} onChange={(event) => setAnswers((current) => ({ ...current, phone: event.target.value }))} placeholder="04XX XXX XXX" /></label><button onClick={submitContact} disabled={!answers.name.trim() || !answers.phone.trim()}>Continue →</button></div>}
          {step === 5 && <button className="view-lead-button" onClick={viewLead}>View lead in the business inbox →</button>}
          <p className="chat-disclaimer">AI can make mistakes. For emergencies involving immediate danger, call 000.</p>
        </div>
      </section>
    </div>
  );
}

function VoicePanel({ company, close }: { company: CompanyProfile; close: () => void }) {
  const [started, setStarted] = useState(false);
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && close()}>
      <section className="voice-panel" role="dialog" aria-modal="true" aria-label="AI phone call preview">
        <button className="voice-close" onClick={close} aria-label="Close call preview">×</button>
        <span className="voice-label">VOICE FLOW PREVIEW</span>
        <div className={started ? "voice-orb active" : "voice-orb"}><BrandMark compact /><i /><i /><i /></div>
        <h2>{started ? "Call in progress" : "Hear how the agent answers"}</h2>
        <p>{started ? "Web transcript simulation • 00:18" : "This previews the call flow. Connecting a real Australian number is the next integration step."}</p>
        {started ? <div className="call-transcript"><p><span>AI</span>{company.greeting}</p><p><span>You</span>I&apos;ve got a leaking pipe under the kitchen sink.</p><p><span>AI</span>I can help check the fit. Is the property in the Parramatta area, and have you been able to isolate the water?</p></div> : <div className="voice-route"><span>AU number</span><b>→</b><span>AI triage</span><b>→</b><span>Demo booking</span></div>}
        <button className={started ? "hangup" : "start-call"} onClick={() => setStarted((current) => !current)}>{started ? "End preview" : "Start sample call"}</button>
        <small>AI identity disclosed at the beginning of every call.</small>
      </section>
    </div>
  );
}

function LeadInbox({ leads, selected, setSelected, exportLeads }: { leads: Lead[]; selected: Lead | null; setSelected: (lead: Lead) => void; exportLeads: () => void }) {
  return (
    <div className="admin-view lead-view">
      <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><b>/</b>Lead inbox</div><div className="top-actions"><button className="icon-button" aria-label="Notifications">◔<i /></button><span className="avatar">TR</span></div></header>
      <div className="content-wrap">
        <div className="page-heading"><div><span className="eyebrow">AI-qualified enquiries</span><h1>Every lead, already understood.</h1><p>Chat and phone enquiries arrive with fit, urgency and the next step attached.</p></div><button className="button secondary" onClick={exportLeads}>Export demo report</button></div>
        <div className="lead-stats"><div><span className="stat-icon coral">◎</span><p><small>Total enquiries</small><strong>{leads.length}</strong><em>+24% this week</em></p></div><div><span className="stat-icon green">✓</span><p><small>Strong-fit leads</small><strong>{leads.filter((lead) => lead.fit === "Strong fit").length}</strong><em>Ready to action</em></p></div><div><span className="stat-icon blue">▣</span><p><small>Appointments held</small><strong>{leads.filter((lead) => lead.booking.includes("day") || lead.booking.includes("Today") || lead.booking.includes("Thursday")).length}</strong><em>Demo calendar</em></p></div></div>
        <div className="inbox-layout">
          <section className="lead-list-panel"><div className="list-toolbar"><strong>Recent enquiries</strong><div><button className="filter-active">All</button><button>Strong fit</button><button>Review</button></div></div>
            <div className="lead-list">{leads.length ? leads.map((lead) => <button key={lead.id} className={selected?.id === lead.id ? "lead-row selected" : "lead-row"} onClick={() => setSelected(lead)}><span className="lead-avatar">{lead.initials}</span><span className="lead-main"><strong>{lead.name}</strong><small>{lead.request} • {lead.suburb}</small></span><span className={lead.fit === "Strong fit" ? "fit-pill strong" : "fit-pill possible"}>{lead.fit}</span><span className="lead-score">{lead.score}<small>/100</small></span><span className="lead-channel">{lead.channel}</span><time>{lead.time}</time></button>) : <div className="lead-empty"><strong>No sample leads yet</strong><p>Complete a demonstration chat to add the first enquiry for this company.</p></div>}</div>
          </section>
          {selected ? <aside className="lead-detail"><div className="detail-top"><span className="lead-avatar large">{selected.initials}</span><div><small>{selected.id}</small><h2>{selected.name}</h2><p>{selected.request} • {selected.suburb}</p></div><button>•••</button></div><div className="assessment"><div><span className={selected.fit === "Strong fit" ? "assessment-check" : "assessment-check possible-check"}>✓</span><p><small>AI FIT ASSESSMENT</small><strong>{selected.fit}</strong></p><b>{selected.score}</b></div><p>{selected.summary}</p></div><div className="detail-grid"><div><small>CHANNEL</small><strong>{selected.channel}</strong></div><div><small>REQUESTED TIME</small><strong>{selected.booking}</strong></div><div><small>SERVICE</small><strong>{selected.request}</strong></div><div><small>LOCATION</small><strong>{selected.suburb}, NSW</strong></div></div><div className="next-action"><small>RECOMMENDED NEXT ACTION</small><strong>{selected.fit === "Strong fit" ? "Confirm the demonstration booking" : "Review service area and call back"}</strong><p>The agent has collected the key details. No real customer contact will be made in demo mode.</p></div><button className="detail-primary">Mark as contacted</button><button className="detail-secondary">View conversation</button></aside> : <aside className="lead-detail lead-empty-detail"><strong>No lead selected</strong><p>This company does not have any sample enquiries yet.</p></aside>}
        </div>
      </div>
    </div>
  );
}
