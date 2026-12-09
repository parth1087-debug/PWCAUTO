/* Connect with Claude: how the master id connects Claude to the demo data through MCP, and what to ask Claude to make.
   The access key is never shown here: it goes only to the people who need it, outside the app. */
import React, { useState } from 'react';
import { Plug, ListChecks, Wrench, Sparkles, BarChart3, Presentation, Clapperboard, FileSpreadsheet, FileText, LayoutDashboard, Copy, Check, Database, ShieldCheck, CircleHelp, Search } from 'lucide-react';
import { useApp } from '../App.jsx';
import { PageHead, Tag } from '../components/ui.jsx';
import { DEMO_LIST } from '../lib/data.js';
import { PLANTDB_URL } from '../shared/index.js';
import './guide.css';

const BASE = PLANTDB_URL.replace(/\/mcp\/?$/, '');
const LINK = `${BASE}/mcp/<access-key>`;
const NAME = 'Faclon Plant Data';

const Sec = ({ id, icon: I, title, lead, children }) => (
  <section className="gd-sec card" id={id}>
    <h2><span className="gd-ic"><I size={17} /></span>{title}</h2>
    {lead && <p className="gd-lead">{lead}</p>}
    {children}
  </section>
);

function CopyBtn({ text, label = 'Copy' }) {
  const { toast } = useApp(); const [ok, setOk] = useState(false);
  const go = () => navigator.clipboard?.writeText(text).then(() => { setOk(true); toast('Copied.'); setTimeout(() => setOk(false), 1600); }, () => toast('The browser did not allow the copy.'));
  return <button className="btn sm" onClick={go}>{ok ? <Check /> : <Copy />}{ok ? 'Copied' : label}</button>;
}
const Code = ({ children }) => (
  <div className="row" style={{ gap: 8, alignItems: 'flex-start', margin: '8px 0' }}>
    <pre className="mono" style={{ flex: 1, margin: 0, padding: '10px 12px', background: 'var(--bg-2)', border: '1px solid var(--line)', borderRadius: 8, fontSize: 12.5, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{children}</pre>
    <CopyBtn text={children} />
  </div>
);

/* The tools that Claude gets, by group. The names are the real MCP tool names. */
const TOOLS = [
  ['Plant data', 'KPIs, trends, OEE losses, production, energy, quality, asset health and a diagnosis for one asset, tag history.', ['get_kpis', 'get_kpi_trend', 'get_oee_losses', 'get_production', 'get_energy', 'get_quality', 'get_asset_health', 'diagnose_asset', 'get_tag_history']],
  ['Plant model', 'The UNS tree of each plant: sites, areas, lines, assets, tags, and where each value comes from.', ['uns_browse', 'uns_search', 'get_ontology', 'get_data_sources']],
  ['Prince Pipes group', 'All 8 plants and 844 machines: group overview, one plant, machine list with filters, one machine, open alerts.', ['get_group_overview', 'get_plant', 'list_machines', 'get_machine', 'get_group_alerts']],
  ['App content', 'Dashboards, forms, process views, messages, documents, agents and policies of each demo.', ['list_artefacts', 'get_artefact', 'get_mimics', 'list_form_submissions', 'get_setpoints', 'list_messages', 'search_docs', 'list_agents', 'get_policy']],
  ['Screenshots', 'A picture of each screen of the app (1600 × 900), with its title and link. Use them in slides, documents and videos.', ['list_screenshots', 'get_screenshot']],
  ['Write to the app', 'Claude can save a new dashboard, form, sheet, document or HTML page into the Artefactory of a demo.', ['create_artefact', 'update_artefact', 'submit_form']],
];

/* What to ask. Each prompt names the demo id, so Claude calls the right database. */
const RECIPES = [
  { icon: BarChart3, title: 'Data analysis', out: 'Tables, charts and a finding', use: 'Before a meeting: find the story in the data.',
    prompt: `Use ${NAME}. For the demo "pipes" (Prince Pipes and Fittings), compare the 8 plants on OEE, unplanned downtime, energy per tonne and rejection. Use get_group_overview and get_plant. Show one table, one chart, and the 3 largest gaps with their causes. Then name the one plant and the one action that gives the most value.` },
  { icon: Search, title: 'Root cause of one problem', out: 'Cause, evidence and action', use: 'To explain one alert in detail.',
    prompt: `Use ${NAME}. In the demo "pipes", what is wrong with machine EX-11 at Begusarai? Use get_machine and get_group_alerts. Give the cause, the evidence, the cost of one day of stop, and the action with its owner.` },
  { icon: Presentation, title: 'Management deck (PPT)', out: 'A .pptx with screenshots of the dashboards', use: 'For the MD or a steering meeting.',
    prompt: `Use ${NAME}. Make a 7-slide PowerPoint for the managing director of Prince Pipes (demo "pipes"). Slide 1: the group in numbers. Slides 2 to 6: overview, production, quality, maintenance, utility. For each slide, call list_screenshots with demo "pipes", pick the matching dashboard, put the screenshot on the slide and add 3 short findings from the data. Slide 7: the 5 decisions with their value. Use a clean white style.` },
  { icon: Clapperboard, title: 'Demo video', out: 'Script, scene list and voice-over text', use: 'A 2-minute video that you can send before a meeting.',
    prompt: `Use ${NAME}. Make a 2-minute demo video plan for the demo "pipes". Pick 8 screenshots with list_screenshots. For each scene give: the screenshot id and link, the time on screen, what to zoom on, and the voice-over text (about 25 words). Start with the problem, end with the value. Then make one HTML page that plays the scenes in order with the text as captions.` },
  { icon: FileSpreadsheet, title: 'Excel workbook', out: 'An .xlsx with one sheet for each topic', use: 'When the customer wants the numbers.',
    prompt: `Use ${NAME}. For the demo "pipes", make an Excel workbook: sheet 1 the 8 plants with all KPIs, sheet 2 the machines in breakdown or below a health score of 60 (list_machines), sheet 3 the open alerts. Add totals and a chart on sheet 1.` },
  { icon: FileText, title: 'One-pager or proposal', out: 'A Word or PDF document', use: 'After the meeting: a summary to leave behind.',
    prompt: `Use ${NAME}. Write a one-page summary for Prince Pipes (demo "pipes"): the 3 problems we found in the data, what the Connected Plant does about each, and the value in rupees per year. Add 2 screenshots from list_screenshots. Make it a Word document.` },
  { icon: LayoutDashboard, title: 'A new dashboard in the app', out: 'A new artefact in the Artefactory', use: 'To show that the customer can ask for any view.',
    prompt: `Use ${NAME}. In the demo "pipes", create a dashboard artefact called "Begusarai recovery plan" with create_artefact. Put in it the OEE, the unplanned downtime and the open breakdowns of Begusarai. Then give me the link to open it.` },
];

export default function ClaudeMcp() {
  const [dq, setDq] = useState('');
  const demos = DEMO_LIST.filter(d => !dq.trim() || `${d.id} ${d.name} ${d.company}`.toLowerCase().includes(dq.trim().toLowerCase()));
  const toc = [['connect', 'Connect'], ['check', 'Check'], ['tools', 'What Claude gets'], ['recipes', 'What to ask'], ['demos', 'Demo ids'], ['rules', 'Rules']];
  return (
    <div className="page gd">
      <PageHead title="Connect with Claude · MCP" sub="The demo data, the dashboards and their screenshots are open to Claude through one MCP link. Use Claude to analyse the data and to make a deck, a video, a sheet or a document from the demo." />
      <nav className="gd-toc card" aria-label="Contents">{toc.map(([id, t]) => <a key={id} href="#/claude" onClick={e => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>{t}</a>)}</nav>

      <Sec id="connect" icon={Plug} title="1 · Connect Claude" lead="Add the link one time. After that, each chat in Claude can use the demo data.">
        <p style={{ margin: '4px 0' }}><b>The link</b> has an access key at the end. The key is not shown in the app. Use the full link that Faclon gave you, and keep it like a password.</p>
        <Code>{LINK}</Code>
        <ol className="gd-steps">
          <li><b>Claude on the web or the desktop app:</b> open <b>Settings → Connectors</b>, select <b>Add custom connector</b>, type the name <b>{NAME}</b> and paste the full link. No sign-in is needed. In a chat, switch the connector on from the tools menu.</li>
          <li><b>Claude Code:</b> run this command one time, with the full link.</li>
        </ol>
        <Code>{`claude mcp add --transport http faclon-plant-data ${LINK}`}</Code>
        <div className="gd-note"><CircleHelp size={15} /><div>The link changed on 9 December 2026 from <span className="mono">pwc-plantdb.us.iosense.io</span> to <span className="mono">{BASE.replace('https://', '')}</span>. The key is the same. If a connector stopped working, replace the host name in its link.</div></div>
      </Sec>

      <Sec id="check" icon={ListChecks} title="2 · Check the connection" lead="Ask this in a new chat. Claude must answer with the list of demos.">
        <Code>{`Use ${NAME}. List the demo databases with their company names.`}</Code>
        <ul>
          <li>If Claude says it has no such tool: the connector is off in this chat, or the link is not complete.</li>
          <li>If the connector shows an error 401 (unauthorized): the access key in the link is wrong or missing.</li>
        </ul>
      </Sec>

      <Sec id="tools" icon={Wrench} title="3 · What Claude gets" lead="These tools only read the demo data, except the last group, which can save new artefacts in the app.">
        <table className="t" style={{ marginTop: 6 }}><thead><tr><th>Group</th><th>What it gives</th><th>Tools</th></tr></thead><tbody>
          {TOOLS.map(([g, d, list]) => <tr key={g}><td style={{ whiteSpace: 'nowrap' }}><b>{g}</b></td><td className="muted">{d}</td><td>{list.map(t => <span key={t} className="mono" style={{ fontSize: 11.5, display: 'inline-block', marginRight: 6 }}>{t}</span>)}</td></tr>)}
        </tbody></table>
        <div className="gd-note"><CircleHelp size={15} /><div>Most tools need a demo id (see section 5). The Prince Pipes group tools need no demo id. They cover all 8 plants.</div></div>
      </Sec>

      <Sec id="recipes" icon={Sparkles} title="4 · What to ask" lead="Copy a prompt, paste it in Claude and change the demo id or the plant. Claude calls the tools, then makes the file.">
        <div className="grid g2" style={{ marginTop: 8 }}>
          {RECIPES.map(r => <div key={r.title} className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="row" style={{ gap: 10 }}><span className="gd-ic"><r.icon size={16} /></span><div className="grow"><b>{r.title}</b><div className="muted" style={{ fontSize: 12.5 }}>{r.use}</div></div><Tag>{r.out}</Tag></div>
            <pre className="mono" style={{ margin: 0, padding: '10px 12px', background: 'var(--bg-2)', border: '1px solid var(--line)', borderRadius: 8, fontSize: 12, whiteSpace: 'pre-wrap', flex: 1 }}>{r.prompt}</pre>
            <div><CopyBtn text={r.prompt} label="Copy prompt" /></div>
          </div>)}
        </div>
        <div className="gd-note"><CircleHelp size={15} /><div><b>For a deck, a sheet or a document,</b> use Claude on the web or the desktop app with file creation on: Claude gives you the .pptx, .xlsx or .docx to download. <b>For a video,</b> Claude makes the plan, the captions and a page that plays the scenes; record that page, or put the screenshots and the voice-over text in a video tool.</div></div>
      </Sec>

      <Sec id="demos" icon={Database} title="5 · Demo ids" lead="Use the id in the prompt, for example demo &quot;pipes&quot;. Each id is one plant database.">
        <label className="search u-search" style={{ maxWidth: 320, margin: '6px 0 8px' }}><Search size={14} /><input value={dq} onChange={e => setDq(e.target.value)} placeholder="Search a demo" aria-label="Search a demo" /></label>
        <table className="t"><thead><tr><th>Id</th><th>Demo</th><th>Company</th></tr></thead><tbody>
          {demos.map(d => <tr key={d.id}><td className="mono">{d.id}</td><td>{d.name}</td><td className="muted">{d.company}</td></tr>)}
        </tbody></table>
      </Sec>

      <Sec id="rules" icon={ShieldCheck} title="6 · Rules">
        <ul>
          <li><b>The data is demo data.</b> Say so when you send a file made from it to a customer.</li>
          <li><b>The link is a key.</b> Do not show it on a shared screen, do not put it in a deck, and do not send it to a customer.</li>
          <li><b>Check what Claude writes.</b> Read each number in a deck against the dashboard before you send it.</li>
          <li><b>Artefacts that Claude saves</b> appear in the Artefactory of that demo for every user of the demo. Give them a clear name.</li>
        </ul>
      </Sec>
    </div>
  );
}
