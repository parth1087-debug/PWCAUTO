/* Presenter guide: the master read-me for the person who gives the demo. Shown to the master user only. */
import React, { useEffect, useState } from 'react';
import { MessageSquare, Folder, Zap, Layers, Settings as Cog, Lightbulb, MonitorDot, CircleHelp, Printer, ExternalLink, Search, Bot, Inbox, PanelLeft, Database, ShieldCheck, Play } from 'lucide-react';
import { useApp } from '../App.jsx';
import { PageHead, Tag } from '../components/ui.jsx';
import { DEMO_LIST } from '../lib/data.js';
import { DEPLOYED, UNS_BASE } from '../shared/index.js';
import { liveStatus } from '../lib/live.js';
import './guide.css';

export const BRUCE_URL = 'https://bruce.us.iosense.io/';
export const unsUrl = demoId => (DEPLOYED[demoId]?.uns?.workspace ? UNS_BASE + DEPLOYED[demoId].uns.workspace : UNS_BASE);

const Sec = ({ id, icon: I, title, lead, children }) => (
  <section className="gd-sec card" id={id}>
    <h2><span className="gd-ic"><I size={17} /></span>{title}</h2>
    {lead && <p className="gd-lead">{lead}</p>}
    {children}
  </section>
);
const Say = ({ children }) => <blockquote className="gd-say"><b>Say</b>{children}</blockquote>;
const Go = ({ to, children }) => { const { nav } = useApp(); return <button className="gd-go" onClick={() => nav(to)}>{children}<ExternalLink size={12} /></button>; };

export default function Guide() {
  const app = useApp();
  const [st, setSt] = useState(null);
  useEffect(() => { liveStatus().then(setSt).catch(() => setSt({})); }, []);
  const bruce = id => st?.provider?.[id] === 'bruce';
  const liveNames = DEMO_LIST.filter(d => bruce(d.id)).map(d => d.name);
  const toc = [['what', 'What this is'], ['flow', 'A 15-minute demo flow'], ['copilot', 'Copilot'], ['boards', 'Decision boards and Monitoring'], ['artefactory', 'Artefactory'], ['autopilot', 'Autopilot'], ['context', 'Context'], ['settings', 'Settings'], ['nuances', 'Things to know'], ['plants', 'The plants'], ['honest', 'What is real and what is demo']];
  return (
    <div className="page gd">
      <PageHead title="Presenter guide" sub="The master read-me for the Faclon person who gives the demo. Only the Master user sees this page.">
        <button className="btn" onClick={() => window.print()}><Printer />Print</button>
      </PageHead>
      <nav className="gd-toc card" aria-label="Contents">{toc.map(([id, t]) => <a key={id} href={`#/guide`} onClick={e => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>{t}</a>)}</nav>

      <Sec id="what" icon={Lightbulb} title="What this is, in one word" lead="One word: a Copilot for the plant. One sentence: it connects every machine, KPI and document of a plant in one model, and AI agents use that model to explain problems, recommend actions and run routine work, with a person approving anything that matters.">
        <ul>
          <li><b>If the customer asks for a name:</b> call the app the <b>Plant Copilot</b>. Call the technology under it <b>Bruce</b> (Faclon's agent platform) on a <b>UNS</b> (the plant model).</li>
          <li><b>The three ideas to land:</b> one plant model (context), agents that reason over it with evidence, and people who decide.</li>
          <li><b>What it is not:</b> it is not a SCADA and it does not control the plant. It never writes to a PLC or DCS (policy P-01).</li>
        </ul>
        <Say>Your data is in many systems. We put it in one model of the plant. Then agents answer questions, find root causes and prepare actions. Your people approve.</Say>
      </Sec>

      <Sec id="flow" icon={Play} title="A 15-minute demo flow" lead="Pick the plant nearest to the customer's industry from the selector at the top. Then follow these steps.">
        <ol className="gd-steps">
          <li><b>Copilot (2 min).</b> Open <Go to="copilot">Copilot</Go>. Click the first suggestion, “What needs my attention…”. Show the tool calls, the evidence and the “Next action”.</li>
          <li><b>One alert to root cause (3 min).</b> Open the RCA board under Decision boards. Select the top anomaly. Show the trend, the cause, the evidence and the recommendation. Click “Raise work order”, then show it waiting in <Go to="messages">Messages</Go>.</li>
          <li><b>See the plant (3 min).</b> Open a process view under Monitoring (kiln line, SLD, camera wall, golden batch…). Wait for a 10-second refresh. Click the equipment in alarm, then open its twin.</li>
          <li><b>Recommend, do not just report (2 min).</b> Open the setpoint board. Show current against recommended, the ₹ gain and Approve.</li>
          <li><b>Create something live (2 min).</b> Ask the Copilot: “Create a real-time monitor for …” or “Create a shift checklist form”. Open it from the answer. It is now in the <Go to="artefactory">Artefactory</Go>.</li>
          <li><b>It runs by itself (2 min).</b> Open <Go to="autopilot">Autopilot</Go>. Show the trigger groups. Open one workflow and click “Run now”.</li>
          <li><b>Why you can trust it (1 min).</b> Open <Go to="context/connectors">Context</Go>: every connector, what it can read and do, the plant model and the policies.</li>
        </ol>
        <p className="muted">Every artefact has a <b>Help</b> button with a “Demo story” tab. Use it when you are not sure what to say on a screen.</p>
      </Sec>

      <Sec id="copilot" icon={MessageSquare} title="Copilot" lead="A chat that knows the plant. You ask in plain language. It reads live data, cites its evidence and proposes the next action.">
        <ul>
          <li><b>Use it for:</b> “why is X high”, “what needs attention”, “compare this week with baseline”, “what is affected if this trips”, and to create dashboards, forms and reports.</li>
          <li><b>What to point at:</b> the line “Routed to …” (which agent answered), the tool calls (what data it read), the evidence chips, and the action buttons.</li>
          <li><b>Ask Copilot</b> at the top right opens the same chat on any page. On an artefact, it asks about that artefact.</li>
          <li><b>Search</b> (top bar, or Ctrl/⌘ + K) finds assets, tags, KPIs, artefacts and policies.</li>
        </ul>
        <div className="gd-note"><Bot size={15} /><div><b>How to know the Copilot is connected to Bruce.</b> Look at the line above the answer. If it says <Tag c="good">Live</Tag> and “Live on Bruce”, a real Bruce agent on Claude wrote the answer. If it says “Routed to Plant Copilot · I/O Sense” with no Live tag, the in-app demo engine answered. You can also check <Go to="settings/agents">Settings › Agents</Go>.
          <div style={{ marginTop: 6 }}>Connected to Bruce now: <b>{st == null ? 'checking…' : liveNames.length ? liveNames.join(', ') : 'none (server not reachable from this browser)'}</b>. The other plants answer from the in-app engine. Both use the same plant data.</div></div></div>
      </Sec>

      <Sec id="boards" icon={MonitorDot} title="Decision boards and Monitoring" lead="The two groups in the sidebar. They are shortcuts to artefacts.">
        <ul>
          <li><b>Decision boards</b> tell a story and ask for a decision: alerts with root cause, maintenance recommendations, setpoint optimisation, plans, capex, briefings.</li>
          <li><b>Monitoring</b> is for watching the plant live: live dashboards, process views (SCADA-like drawings), networks, camera views and trends.</li>
          <li><b>Process views</b> refresh every 10 seconds. Grey means normal. Colour means a problem. Click any equipment for its values, its twin or the Copilot.</li>
          <li><b>To move an artefact</b> between the groups, open it and use “Show in” at the top.</li>
        </ul>
      </Sec>

      <Sec id="artefactory" icon={Folder} title="Artefactory" lead="The library of everything people and agents have made: dashboards, process views, HTML reports, forms, sheets, presentations and documents. It is shared by all users.">
        <ul>
          <li><b>Use it for:</b> finding a board, opening it full screen or in a new tab, sharing a link, downloading, and going back to an older version.</li>
          <li><b>Every save is a version.</b> Open an artefact, then “Versions”, to see who changed what, and restore.</li>
          <li><b>Create with Copilot:</b> ask for it in words. The agent saves it here. Agents can also create artefacts through MCP tools.</li>
          <li><b>Forms</b> are real: fill one, submit, and the entry is stored with name and time. See “Submissions”.</li>
        </ul>
        <div className="gd-note"><CircleHelp size={15} /><div><b>How to open the read-me of an artefact.</b> Open any artefact and click <b>Help</b> at the top right, or press <kbd>?</kbd>. “For you” explains the purpose, how to use it and how it was built. “Demo story” gives the talk track for that screen (Master user only), with a “Copy talk track” button.</div></div>
      </Sec>

      <Sec id="autopilot" icon={Zap} title="Autopilot" lead="Agentic workflows that start by themselves on a trigger and run to a checked result. A person approves anything that changes a plant system.">
        <ul>
          <li><b>Triggers:</b> alert conditions (one or a set), a request to the Copilot, an event in ERP / CMMS / LIMS, a vision detection, KPI drift or a forecast, a schedule, a form or approval, another workflow finishing, or an outside signal such as weather.</li>
          <li><b>Every workflow has the same shape:</b> Trigger → Context → Agents → Approval → Action → Verify → Learn.</li>
          <li><b>What to show:</b> group by trigger, open one workflow, read the conditions and the approval gate, click “Run now”, then open “Live activity”.</li>
        </ul>
        <Say>Today an engineer notices the alarm, finds the cause, raises the work order and follows up. Here the system does those steps and waits for the engineer's approval.</Say>
      </Sec>

      <Sec id="context" icon={Layers} title="Context" lead="What the agents know. This is why the answers are specific to the plant and can be trusted.">
        <ul>
          <li><b>UNS ontology:</b> the plant model as a tree (enterprise, site, area, line, machine, tag). Some plants also show relationships: what feeds, supplies or affects what.</li>
          <li><b>Data sources:</b> where each tag comes from (PLC, DCS, meters, LIMS, ERP…), with its address and the path into the model.</li>
          <li><b>Skills and Docs:</b> the methods agents follow, and the manuals, SOPs and past RCAs they cite.</li>
          <li><b>Connectors:</b> the systems agents can read, and the MCP link for this plant's data.</li>
          <li><b>Policies:</b> what agents may and may not do. P-01: never write to control systems. P-03 and P-04: work orders and purchases need approval. P-10: every number needs a source.</li>
        </ul>
      </Sec>

      <Sec id="settings" icon={Cog} title="Settings" lead="Administration. Mostly for questions from IT.">
        <ul>
          <li><b>Users:</b> one Master user sees every plant. Each plant also has its own user who sees only that plant. Switch user from the box at the top of the sidebar (it has a search).</li>
          <li><b>Agents:</b> the agents of this plant, their tools, policies and Bruce ids.</li>
          <li><b>Data:</b> the demo clock and the data model. <b>Usage</b>, <b>Notifications</b> and <b>Logs</b>: cost, alerts and the audit trail of every action.</li>
        </ul>
        <div className="gd-note"><ExternalLink size={15} /><div>Under Settings in the sidebar there are two links that open in a new tab: <a href={BRUCE_URL} target="_blank" rel="noreferrer"><b>Bruce</b></a> (the agent platform: agents, skills, connectors) and <a href={unsUrl(app.demoId)} target="_blank" rel="noreferrer"><b>UNS</b></a> (the live plant model, where this plant has one). You need a Faclon sign-in for both.</div></div>
      </Sec>

      <Sec id="nuances" icon={ShieldCheck} title="Things to know before you present">
        <ul>
          <li><b>Sign-in:</b> faclon / Demo@2026. Stay on the <b>Master</b> user so you can change plant and see the Demo story tabs.</li>
          <li><b>Change plant:</b> the selector next to the search bar. Opening an artefact of another plant changes the plant for you.</li>
          <li><b>Sidebar:</b> the button at the top left shows it full, as icons, or hides it. Hide it when you present a process view.</li>
          <li><b>Period:</b> dashboards have a period selector (default 7 days). The 6-month view includes the months before go-live, so KPIs look closer to baseline there.</li>
          <li><b>Themes:</b> six themes in the user menu. Dark themes look good on a projector for process views.</li>
          <li><b>Live values</b> change every 10 seconds. The “Live” dot and time are at the top right.</li>
          <li><b>Approvals</b> go to <Go to="messages">Messages</Go>. Approving there completes the story of “a person decides”.</li>
          <li><b>If a live Copilot answer is slow</b> (30–60 s on Bruce), talk through the tool calls while it runs, or use the in-app plants.</li>
          <li><b>Open in new tab</b> on any artefact gives a clean full-screen page for a second monitor.</li>
        </ul>
      </Sec>

      <Sec id="plants" icon={Database} title="The plants" lead="Pick by the customer's industry. Each has its own data, alerts, agents and screens.">
        <div className="scroll-x"><table className="t"><thead><tr><th>Plant</th><th>Company (invented)</th><th>Industry</th><th>Copilot</th><th>UNS</th></tr></thead><tbody>
          {DEMO_LIST.map(d => <tr key={d.id} className="click" onClick={() => { app.setDemo(d.id); app.toast(`Plant changed to ${d.company}`); }}><td className="b">{d.name}</td><td>{d.company}</td><td className="muted">{d.industry}</td>
            <td>{st == null ? '…' : bruce(d.id) ? <Tag c="good">Live on Bruce</Tag> : <Tag c="line">In-app engine</Tag>}</td><td>{DEPLOYED[d.id]?.uns ? <Tag c="info">Live workspace</Tag> : <span className="muted">in-app</span>}</td></tr>)}
        </tbody></table></div>
        <p className="muted" style={{ marginTop: 8 }}>Click a row to change to that plant.</p>
      </Sec>

      <Sec id="honest" icon={Inbox} title="What is real and what is demo" lead="Say this plainly if asked. It builds trust.">
        <ul>
          <li><b>Demo:</b> all plant data is generated. Company names are invented, except where a customer example was asked for. Camera views are drawn scenes, not footage. Run counts, savings and tariffs are illustrative.</li>
          <li><b>Real:</b> the app, the artefact database, the MCP server, the Bruce agents on Claude (for the connected plants) and the UNS workspaces are real and running.</li>
          <li><b>Not connected in the demo:</b> ERP, CMMS and control systems. “Raise work order” and “Approve” record the step; they do not call SAP. In a project these go through I/O Connect and the MCP gateway.</li>
          <li><b>In a real project:</b> data comes from the customer's systems through I/O Connect into the UNS. The same agents and boards then work on real data.</li>
        </ul>
      </Sec>
    </div>
  );
}
