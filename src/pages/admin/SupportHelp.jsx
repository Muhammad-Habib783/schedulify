import { useState } from "react";

import { deleteTicket, getSettings, getTickets, setTicketStatus } from "../../utils/adminData";

import { formatDate } from "../../utils/helpers";


const FILTERS = [
    { key: "all", label: "All" },
    { key: "open", label: "Open" },
    { key: "resolved", label: "Resolved" }
];

const GUIDE = [
    {
        title: "Waiting time",
        text: "Waiting Time = Turnaround − Burst. It counts time spent in the ready queue, not the time before the first run."
    },
    {
        title: "Priority numbers",
        text: "A smaller number means a higher priority. Priority 1 runs before priority 3."
    },
    {
        title: "Round Robin quantum",
        text: "A very small quantum creates many switches. A very large one behaves like FCFS."
    },
    {
        title: "Idle CPU time",
        text: "When no process has arrived, the Gantt chart shows an Idle block until the next arrival."
    }
];


export default function SupportHelp() {
    const [tickets, setTickets] = useState(getTickets);
    const [filter, setFilter] = useState("all");

    const settings = getSettings();

    const refresh = () => setTickets(getTickets());

    const visible = tickets.filter(
        (ticket) => filter === "all" || ticket.status === filter
    );

    const handleDelete = (ticket) => {
        if (window.confirm("Delete this ticket?")) {
            deleteTicket(ticket.id);
            refresh();
        }
    };

    return (
        <>
            <section className="dash-card">

                <div className="dash-card-head">
                    <div>
                        <h3>Support Tickets</h3>
                        <p>Questions and problems sent in by users.</p>
                    </div>
                </div>

                <div className="dash-tabs three-up" role="tablist" aria-label="Filter tickets">
                    {FILTERS.map((item) => (
                        <button
                            key={item.key}
                            type="button"
                            role="tab"
                            aria-selected={filter === item.key}
                            className="dash-tab"
                            onClick={() => setFilter(item.key)}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                <div className="ticket-list">
                    {visible.map((ticket) => (
                        <article className="ticket" key={ticket.id}>

                            <div className="ticket-top">
                                <h4>{ticket.subject}</h4>

                                <span
                                    className={
                                        ticket.status === "open"
                                            ? "status blocked"
                                            : "status active"
                                    }
                                >
                                    {ticket.status}
                                </span>
                            </div>

                            <p>{ticket.message}</p>

                            <div className="ticket-foot">
                                <small>
                                    {ticket.userName} · {formatDate(ticket.createdAt)}
                                </small>

                                <div className="row-actions">
                                    <button
                                        type="button"
                                        className="link-button"
                                        onClick={() => {
                                            setTicketStatus(
                                                ticket.id,
                                                ticket.status === "open" ? "resolved" : "open"
                                            );
                                            refresh();
                                        }}
                                    >
                                        {ticket.status === "open" ? "Mark Resolved" : "Reopen"}
                                    </button>

                                    <button
                                        type="button"
                                        className="link-button danger"
                                        onClick={() => handleDelete(ticket)}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>

                        </article>
                    ))}

                    {visible.length === 0 && (
                        <p className="side-hint">No tickets here.</p>
                    )}
                </div>

            </section>

            <section className="dash-card">

                <div className="dash-card-head">
                    <div>
                        <h3>Quick Answers</h3>
                        <p>
                            Common questions. Users can write to{" "}
                            <strong className="strong">{settings.supportEmail}</strong>.
                        </p>
                    </div>
                </div>

                <div className="formula-grid guide-grid">
                    {GUIDE.map((item) => (
                        <div className="formula" key={item.title}>
                            <strong>{item.title}</strong>
                            <span className="plain-text">{item.text}</span>
                        </div>
                    ))}
                </div>

            </section>
        </>
    );
}