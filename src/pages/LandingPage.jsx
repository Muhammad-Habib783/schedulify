import { useEffect, useRef, useState } from "react";

import { Link } from "react-router-dom";

import {
    Activity,
    ArrowRight,
    BarChart3,
    ChevronDown,
    Cpu,
    Database,
    GitCompareArrows,
    ListChecks,
    Menu,
    Play,
    X
} from "lucide-react";

import ThemeToggle from "../components/common/ThemeToggle";

import { useTheme } from "../context/ThemeContext";

import { IDLE, REGISTRY, getAlgorithm, runAlgorithm } from "../data/algorithms";

import { SAMPLE_PROCESSES } from "../data/sampleData";


/* =========================================================
   LIVE PREVIEW DATA
   The preview uses the shared scheduling engine, so every
   number on this page is computed, not typed in by hand.
   It always shows the same five algorithms, whatever an
   admin has switched on for users.
========================================================= */

const QUANTUM = 2;

const LANDING_KEYS = ["fcfs", "sjf", "priority", "rr", "srtf"];

const RESULTS = LANDING_KEYS.map((key) => ({
    ...getAlgorithm(key),
    result: runAlgorithm(key, SAMPLE_PROCESSES, QUANTUM)
}));

const BUILT_IN = REGISTRY.filter((algorithm) => algorithm.defaultEnabled);

const formatAverage = (value) => value.toFixed(2);

const shadeFor = (id) => {
    const index = SAMPLE_PROCESSES.findIndex((process) => process.id === id);

    return `var(--g${(Math.max(index, 0) % 6) + 1})`;
};


/* =========================================================
   PAGE DATA
   The navigation order must match the order of the sections
   on the page, because the active link is chosen from it.
========================================================= */

const navigation = [
    { label: "Home", id: "home" },
    { label: "Simulator", id: "simulator" },
    { label: "Features", id: "features" },
    { label: "Workflow", id: "workflow" },
    { label: "Algorithms", id: "algorithms" },
    { label: "Analytics", id: "analytics" },
    { label: "Gallery", id: "gallery" },
    { label: "FAQ", id: "faq" }
];

const marqueeItems = [
    "FCFS",
    "SJF",
    "SRTF",
    "Priority Scheduling",
    "Multilevel Queue",
    "Round Robin",
    "Preemptive And Non-Preemptive",
    "Gantt Charts",
    "Turnaround Time",
    "Waiting Time",
    "Response Time",
    "CPU Utilization"
];

const workflowSteps = [
    {
        icon: Database,
        title: "Add Processes",
        text: "Enter each process with the inputs its algorithm needs."
    },
    {
        icon: Cpu,
        title: "Choose An Algorithm",
        text: "Pick a scheduling strategy and set the time quantum if needed."
    },
    {
        icon: Play,
        title: "Run The Simulation",
        text: "Watch the execution order build into a Gantt chart."
    },
    {
        icon: BarChart3,
        title: "Read The Results",
        text: "Review per-process metrics and compare them with other algorithms."
    }
];

const compareMetrics = [
    {
        key: "avgWaiting",
        title: "Average Waiting Time",
        hint: "Time a process spends ready but not running. Lower is better."
    },
    {
        key: "avgTurnaround",
        title: "Average Turnaround Time",
        hint: "Time from arrival to completion. Lower is better."
    }
];

const galleryImages = [
    {
        src: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1000&q=80",
        alt: "Close-up of a processor circuit board",
        title: "The Processor",
        text: "The CPU executes one instruction stream at a time per core."
    },
    {
        src: "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=1000&q=80",
        alt: "CPU chip on a motherboard socket",
        title: "CPU And Socket",
        text: "Cores share the work that the scheduler hands out."
    },
    {
        src: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1000&q=80",
        alt: "Rows of servers in a data center",
        title: "Server Workloads",
        text: "Thousands of processes compete for CPU time on a server."
    },
    {
        src: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1000&q=80",
        alt: "Digital network visualization",
        title: "Connected Systems",
        text: "Processes communicate and wait on each other across a system."
    },
    {
        src: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=1000&q=80",
        alt: "Source code on a monitor",
        title: "Software On The CPU",
        text: "Every program becomes a process the operating system schedules."
    }
];

const faqs = [
    {
        question: "What Is CPU Scheduling?",
        answer:
            "CPU scheduling is how an operating system decides which ready process gets the CPU next. A good schedule keeps the CPU busy while keeping waiting and response times low."
    },
    {
        question: "Which Algorithms Are Supported?",
        answer:
            "Schedulify covers the classic algorithms: first come first served, shortest job first, priority, multilevel queue and round robin, in preemptive and non-preemptive forms. More are added over time."
    },
    {
        question: "Which Algorithm Gives The Lowest Waiting Time?",
        answer:
            "Shortest Remaining Time First usually gives the lowest average waiting time, and Shortest Job First is the best non-preemptive choice. Both can starve long processes, so test your own workload in the comparison chart."
    },
    {
        question: "What Does A Lower Priority Number Mean?",
        answer:
            "In this simulator a lower number means higher priority, so priority 1 runs before priority 3. Some textbooks use the opposite convention, so check your course material."
    },
    {
        question: "What Is The Convoy Effect?",
        answer:
            "When a long process runs first under First Come First Served, shorter processes queue behind it and the average waiting time rises."
    },
    {
        question: "Do I Need To Install Anything?",
        answer:
            "No. The scheduling engine runs in your browser, so results appear instantly as you change the processes."
    }
];


/* =========================================================
   SMALL COMPONENTS
========================================================= */

function SectionHead({ light, bold, text }) {
    return (
        <div className="section-head">
            <h2>
                <span className="title-light">{light}</span>
                <span className="title-bold">{bold}</span>
            </h2>
            <p>{text}</p>
        </div>
    );
}


function Brand() {
    return (
        <a href="#home" className="brand">
            <Cpu size={24} />
            <span>Schedulify</span>
        </a>
    );
}


/* =========================================================
   NAVBAR
   The active link is the last section whose top has passed
   a reference line at 35% of the window height. After a
   click, the clicked link stays active until the smooth
   scroll has stopped, and at the very bottom of the page the
   last link is forced active.
========================================================= */

function Navbar() {
    const [activeSection, setActiveSection] = useState("home");
    const [menuOpen, setMenuOpen] = useState(false);

    const locked = useRef(false);
    const unlockTimer = useRef(0);
    const computeRef = useRef(() => {});

    useEffect(() => {
        let frame = 0;

        const compute = () => {
            frame = 0;

            if (locked.current) return;

            const line = window.innerHeight * 0.35;
            let current = navigation[0].id;

            navigation.forEach((item) => {
                const element = document.getElementById(item.id);

                if (element && element.getBoundingClientRect().top <= line) {
                    current = item.id;
                }
            });

            const atBottom =
                window.innerHeight + window.scrollY >=
                document.documentElement.scrollHeight - 4;

            if (atBottom) {
                current = navigation[navigation.length - 1].id;
            }

            setActiveSection(current);
        };

        computeRef.current = compute;

        const armUnlock = (delay) => {
            window.clearTimeout(unlockTimer.current);

            unlockTimer.current = window.setTimeout(() => {
                locked.current = false;
                compute();
            }, delay);
        };

        const onScroll = () => {
            if (locked.current) {
                armUnlock(160);
                return;
            }

            if (!frame) {
                frame = window.requestAnimationFrame(compute);
            }
        };

        compute();

        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);

        return () => {
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
            window.clearTimeout(unlockTimer.current);

            if (frame) {
                window.cancelAnimationFrame(frame);
            }
        };
    }, []);

    const handleNavigation = (id) => {
        setActiveSection(id);
        setMenuOpen(false);

        locked.current = true;

        window.clearTimeout(unlockTimer.current);

        unlockTimer.current = window.setTimeout(() => {
            locked.current = false;
            computeRef.current();
        }, 700);
    };

    return (
        <header className="navbar">
            <div className="navbar-inner">

                <Brand />

                <nav
                    id="main-navigation"
                    className={`nav-links ${menuOpen ? "nav-open" : ""}`}
                    aria-label="Main navigation"
                >
                    {navigation.map((item) => (
                        <a
                            key={item.id}
                            href={`#${item.id}`}
                            className={
                                activeSection === item.id
                                    ? "nav-link active"
                                    : "nav-link"
                            }
                            aria-current={
                                activeSection === item.id ? "true" : undefined
                            }
                            onClick={() => handleNavigation(item.id)}
                        >
                            {item.label}
                        </a>
                    ))}

                    {/* Only visible inside the phone menu */}

                    <div className="nav-mobile-actions">
                        <Link to="/login" className="pill pill-outline">
                            Log In
                        </Link>

                        <Link to="/signup" className="pill pill-solid">
                            Get Started
                        </Link>
                    </div>
                </nav>

                <div className="nav-actions">
                    <Link to="/login" className="nav-login">Log In</Link>
                    <Link to="/signup" className="pill pill-solid">Get Started</Link>
                </div>

                <ThemeToggle />

                <button
                    className="menu-button"
                    onClick={() => setMenuOpen(!menuOpen)}
                    aria-label={
                        menuOpen
                            ? "Close navigation menu"
                            : "Open navigation menu"
                    }
                    aria-expanded={menuOpen}
                    aria-controls="main-navigation"
                >
                    {menuOpen ? <X size={22} /> : <Menu size={22} />}
                </button>

            </div>
        </header>
    );
}


/* =========================================================
   HERO VISUAL: rotating wireframe sphere of connected nodes
   Drawn on a canvas, so there is no image to fail to load.
   Four brighter nodes stand in for the processes. The line
   colour follows the theme.
========================================================= */

const SPHERE_POINTS = 120;
const SPHERE_LINK_DISTANCE = 0.46;
const HIGHLIGHT_NODES = [8, 37, 66, 95];

function buildSphere() {
    const golden = Math.PI * (3 - Math.sqrt(5));
    const points = [];

    for (let i = 0; i < SPHERE_POINTS; i += 1) {
        const y = 1 - (i / (SPHERE_POINTS - 1)) * 2;
        const radius = Math.sqrt(1 - y * y);
        const theta = golden * i;

        points.push({
            x: Math.cos(theta) * radius,
            y,
            z: Math.sin(theta) * radius
        });
    }

    const edges = [];

    for (let i = 0; i < points.length; i += 1) {
        for (let j = i + 1; j < points.length; j += 1) {
            const distance = Math.hypot(
                points[i].x - points[j].x,
                points[i].y - points[j].y,
                points[i].z - points[j].z
            );

            if (distance < SPHERE_LINK_DISTANCE) {
                edges.push([i, j]);
            }
        }
    }

    return { points, edges };
}


function WireSphere() {
    const { theme } = useTheme();
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;

        if (!canvas) return undefined;

        const ctx = canvas.getContext("2d");

        if (!ctx) return undefined;

        /* same values as --sphere in themes.css */

        const ink = theme === "light" ? "15, 22, 35" : "255, 255, 255";

        const reduceMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        const { points, edges } = buildSphere();

        const tilt = 0.42;
        const cosT = Math.cos(tilt);
        const sinT = Math.sin(tilt);

        let width = 0;
        let height = 0;
        let dpr = 1;
        let angle = 0.6;
        let frame = 0;

        const resize = () => {
            const rect = canvas.getBoundingClientRect();

            dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = rect.width;
            height = rect.height;

            canvas.width = Math.max(1, Math.round(width * dpr));
            canvas.height = Math.max(1, Math.round(height * dpr));
        };

        const draw = () => {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, width, height);

            const cx = width / 2;
            const cy = height / 2;
            const radius = Math.min(width, height) * 0.36;

            const cosA = Math.cos(angle);
            const sinA = Math.sin(angle);

            const projected = points.map((p) => {
                const x1 = p.x * cosA + p.z * sinA;
                const z1 = -p.x * sinA + p.z * cosA;
                const y2 = p.y * cosT - z1 * sinT;
                const z2 = p.y * sinT + z1 * cosT;
                const perspective = 4 / (4 - z2);

                return {
                    x: cx + x1 * radius * perspective,
                    y: cy + y2 * radius * perspective,
                    depth: (z2 + 1) / 2
                };
            });

            ctx.lineWidth = 1;

            edges.forEach(([a, b]) => {
                const pa = projected[a];
                const pb = projected[b];
                const alpha = 0.05 + 0.42 * ((pa.depth + pb.depth) / 2);

                ctx.strokeStyle = `rgba(${ink}, ${alpha.toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(pa.x, pa.y);
                ctx.lineTo(pb.x, pb.y);
                ctx.stroke();
            });

            projected.forEach((p, index) => {
                const isHighlight = HIGHLIGHT_NODES.includes(index);
                const dot = (isHighlight ? 3.4 : 1.3) + p.depth * (isHighlight ? 1.6 : 1.2);

                ctx.fillStyle = `rgba(${ink}, ${(0.25 + 0.75 * p.depth).toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(p.x, p.y, dot, 0, Math.PI * 2);
                ctx.fill();

                if (isHighlight && p.depth > 0.35) {
                    ctx.strokeStyle = `rgba(${ink}, ${(0.28 * p.depth).toFixed(3)})`;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, dot + 7, 0, Math.PI * 2);
                    ctx.stroke();
                }
            });
        };

        const loop = () => {
            angle += 0.0032;
            draw();
            frame = requestAnimationFrame(loop);
        };

        resize();
        draw();

        if (!reduceMotion) {
            frame = requestAnimationFrame(loop);
        }

        const observer = new ResizeObserver(() => {
            resize();
            draw();
        });

        observer.observe(canvas);

        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
        };
    }, [theme]);

    return (
        <div className="wire">
            <div className="wire-box">
                <canvas
                    ref={canvasRef}
                    role="img"
                    aria-label="Rotating wireframe sphere of connected nodes"
                />
            </div>
        </div>
    );
}


/* =========================================================
   TERMS MARQUEE
========================================================= */

function Marquee() {
    const items = [...marqueeItems, ...marqueeItems];

    return (
        <div className="marquee">
            <p className="marquee-label">
                Built Around Core Scheduling Concepts
            </p>

            <div className="marquee-mask" aria-hidden="true">
                <div className="marquee-track">
                    {items.map((item, index) => (
                        <span className="marquee-item" key={`${item}-${index}`}>
                            {item}
                        </span>
                    ))}
                </div>
            </div>
        </div>
    );
}


/* =========================================================
   LIVE SIMULATOR
========================================================= */

function Simulator() {
    const [selected, setSelected] = useState("fcfs");

    const current = RESULTS.find((item) => item.key === selected);
    const { result } = current;

    /* time labels: skip any that would sit too close together */

    const times = [0, ...result.timeline.map((slice) => slice.end)];
    const ticks = [];
    let lastPosition = -100;

    times.forEach((time, index) => {
        const position = (time / result.totalTime) * 100;
        const isEdge = index === 0 || index === times.length - 1;

        if (isEdge || (position - lastPosition >= 5 && 100 - position >= 5)) {
            ticks.push({ time, position });
            lastPosition = position;
        }
    });

    const shift = (position) => {
        if (position === 0) return "translateX(0)";
        if (position === 100) return "translateX(-100%)";
        return "translateX(-50%)";
    };

    return (
        <div className="sim">

            <div className="sim-tabs" role="tablist" aria-label="Scheduling algorithm">
                {RESULTS.map((item) => (
                    <button
                        key={item.key}
                        role="tab"
                        aria-selected={selected === item.key}
                        className="sim-tab"
                        onClick={() => setSelected(item.key)}
                    >
                        {item.short}
                    </button>
                ))}
            </div>

            <div className="sim-body">

                <div className="sim-title">
                    <h3>{current.name}</h3>
                    <p>{current.rule}</p>
                </div>

                <div className="gantt-wrap">

                    <div className="gantt">
                        {result.timeline.map((slice, index) =>
                            slice.id === IDLE ? (
                                <div
                                    key={`idle-${index}`}
                                    className="gantt-seg idle"
                                    style={{ flexGrow: slice.end - slice.start }}
                                >
                                    Idle
                                </div>
                            ) : (
                                <div
                                    key={`${slice.id}-${index}`}
                                    className="gantt-seg"
                                    style={{
                                        flexGrow: slice.end - slice.start,
                                        background: shadeFor(slice.id)
                                    }}
                                >
                                    {slice.id}
                                </div>
                            )
                        )}
                    </div>

                    <div className="gantt-axis">
                        {ticks.map((tick) => (
                            <span
                                key={tick.time}
                                className="gantt-tick"
                                style={{
                                    left: `${tick.position}%`,
                                    transform: shift(tick.position)
                                }}
                            >
                                {tick.time}
                            </span>
                        ))}
                    </div>

                </div>

                <div className="stats">
                    <div className="stat">
                        <span>Average Waiting Time</span>
                        <strong>{formatAverage(result.avgWaiting)}</strong>
                    </div>

                    <div className="stat">
                        <span>Average Turnaround Time</span>
                        <strong>{formatAverage(result.avgTurnaround)}</strong>
                    </div>

                    <div className="stat">
                        <span>Average Response Time</span>
                        <strong>{formatAverage(result.avgResponse)}</strong>
                    </div>

                    <div className="stat">
                        <span>CPU Utilization</span>
                        <strong>{Math.round(result.utilization)}%</strong>
                    </div>
                </div>

                <div className="table-scroll">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Process</th>
                                <th>Arrival</th>
                                <th>Burst</th>
                                {current.usesPriority && <th>Priority</th>}
                                <th>Completion</th>
                                <th>Turnaround</th>
                                <th>Waiting</th>
                                <th>Response</th>
                            </tr>
                        </thead>

                        <tbody>
                            {result.rows.map((row) => (
                                <tr key={row.id}>
                                    <td>{row.id}</td>
                                    <td>{row.arrival}</td>
                                    <td>{row.burst}</td>
                                    {current.usesPriority && <td>{row.priority}</td>}
                                    <td>{row.completion}</td>
                                    <td>{row.turnaround}</td>
                                    <td>{row.waiting}</td>
                                    <td>{row.response}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <p className="sim-note">
                    Computed live in your browser from the four sample processes
                    above. The full simulator lets you enter your own and use
                    many more algorithms.
                </p>

            </div>

        </div>
    );
}


/* =========================================================
   FEATURES (bento grid, values come from the engine)
========================================================= */

function Features() {
    const fcfs = RESULTS[0].result;

    const waits = RESULTS.map((item) => item.result.avgWaiting);
    const maxWaiting = Math.max(...waits);
    const bestWaiting = Math.min(...waits);

    return (
        <div className="bento">

            <article className="card bento-a">
                <span className="card-icon"><Cpu size={20} /></span>
                <h3>Many Scheduling Algorithms</h3>
                <p>
                    Run preemptive and non-preemptive algorithms on the same
                    set of processes and see how each one behaves.
                </p>

                <div className="card-visual chips">
                    {BUILT_IN.map((algorithm) => (
                        <span className="chip" key={algorithm.key}>
                            {algorithm.short}
                        </span>
                    ))}
                    <span className="chip more">+ More</span>
                </div>
            </article>

            <article className="card bento-b">
                <span className="card-icon"><GitCompareArrows size={20} /></span>
                <h3>Algorithm Comparison</h3>
                <p>
                    Compare average waiting time across algorithms to see which
                    one fits the workload.
                </p>

                <div className="card-visual mini-bars">
                    {RESULTS.map((item) => (
                        <div className="mini-bar" key={item.key}>
                            <span>{item.short}</span>

                            <div className="bar-track">
                                <div
                                    className={
                                        Math.abs(item.result.avgWaiting - bestWaiting) < 1e-9
                                            ? "bar-fill best"
                                            : "bar-fill"
                                    }
                                    style={{
                                        width: `${(item.result.avgWaiting / maxWaiting) * 100}%`
                                    }}
                                />
                            </div>

                            <b>{formatAverage(item.result.avgWaiting)}</b>
                        </div>
                    ))}
                </div>
            </article>

            <article className="card">
                <span className="card-icon"><Activity size={20} /></span>
                <h3>Visual Gantt Charts</h3>
                <p>See which process holds the CPU at every moment.</p>

                <div className="card-visual">
                    <div className="mini-gantt">
                        {fcfs.timeline.map((slice, index) => (
                            <div
                                key={`${slice.id}-${index}`}
                                className={slice.id === IDLE ? "idle" : undefined}
                                style={{
                                    flexGrow: slice.end - slice.start,
                                    background:
                                        slice.id === IDLE ? undefined : shadeFor(slice.id)
                                }}
                            >
                                {slice.id === IDLE ? "" : slice.id}
                            </div>
                        ))}
                    </div>
                </div>
            </article>

            <article className="card">
                <span className="card-icon"><BarChart3 size={20} /></span>
                <h3>Performance Metrics</h3>
                <p>Completion, turnaround, waiting and response time.</p>

                <div className="card-visual">
                    <span className="big-number">{formatAverage(bestWaiting)}</span>
                    <p className="big-caption">
                        Lowest average waiting time on the sample workload.
                    </p>
                </div>
            </article>

            <article className="card bento-e">
                <span className="card-icon"><ListChecks size={20} /></span>
                <h3>Process Management</h3>
                <p>
                    Add, edit and remove processes, save process sets, and
                    return to earlier runs from your history.
                </p>

                <div className="card-visual">
                    <table className="mini-table">
                        <thead>
                            <tr>
                                <th>Process</th>
                                <th>Arrival</th>
                                <th>Burst</th>
                                <th>Priority</th>
                            </tr>
                        </thead>

                        <tbody>
                            {SAMPLE_PROCESSES.map((process) => (
                                <tr key={process.id}>
                                    <td>{process.id}</td>
                                    <td>{process.arrival}</td>
                                    <td>{process.burst}</td>
                                    <td>{process.priority}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </article>

        </div>
    );
}


/* =========================================================
   ALGORITHM COMPARISON CHART
========================================================= */

function CompareChart() {
    const bestWaiting = Math.min(...RESULTS.map((item) => item.result.avgWaiting));

    const bestNames = RESULTS
        .filter((item) => Math.abs(item.result.avgWaiting - bestWaiting) < 1e-9)
        .map((item) => item.short)
        .join(" and ");

    return (
        <div className="compare">

            {compareMetrics.map((metric) => {
                const values = RESULTS.map((item) => item.result[metric.key]);
                const max = Math.max(...values);
                const min = Math.min(...values);

                return (
                    <div className="compare-group" key={metric.key}>

                        <h3>{metric.title}</h3>
                        <p>{metric.hint}</p>

                        {RESULTS.map((item) => {
                            const value = item.result[metric.key];
                            const isBest = Math.abs(value - min) < 1e-9;

                            return (
                                <div className="bar-row" key={item.key}>
                                    <span>{item.short}</span>

                                    <div className="bar-track">
                                        <div
                                            className={
                                                isBest
                                                    ? "bar-fill best"
                                                    : "bar-fill"
                                            }
                                            style={{
                                                width: `${(value / max) * 100}%`
                                            }}
                                        />
                                    </div>

                                    <span className="bar-value">
                                        {formatAverage(value)}
                                    </span>
                                </div>
                            );
                        })}

                    </div>
                );
            })}

            <p className="compare-insight">
                On this sample workload, <strong>{bestNames}</strong> gives the
                lowest average waiting time. Results change with the workload,
                which is why the simulator lets you test your own.
            </p>

        </div>
    );
}


/* =========================================================
   GALLERY
========================================================= */

function GalleryImage({ src, alt }) {
    const [failed, setFailed] = useState(false);

    if (failed) {
        return <div className="gallery-fallback" role="img" aria-label={alt} />;
    }

    return (
        <img
            src={src}
            alt={alt}
            loading="lazy"
            onError={() => setFailed(true)}
        />
    );
}


function Gallery() {
    return (
        <section className="section" id="gallery">

            <div className="container">

                <SectionHead
                    light="The Hardware Behind"
                    bold="Every Schedule"
                    text="Scheduling exists because many processes share a limited number of CPU cores."
                />

                <div className="gallery-grid">
                    {galleryImages.map((image) => (
                        <figure className="gallery-card" key={image.title}>

                            <div className="gallery-media">
                                <GalleryImage src={image.src} alt={image.alt} />
                            </div>

                            <figcaption>
                                <h3>{image.title}</h3>
                                <p>{image.text}</p>
                            </figcaption>

                        </figure>
                    ))}
                </div>

            </div>

        </section>
    );
}


/* =========================================================
   FAQ
========================================================= */

function Faq() {
    const [openIndex, setOpenIndex] = useState(0);

    return (
        <section className="section section-alt" id="faq">

            <div className="container">

                <SectionHead
                    light="Exploring Some"
                    bold="Common Questions"
                    text="Quick answers about CPU scheduling and how this simulator works."
                />

                <div className="faq-list">
                    {faqs.map((item, index) => {
                        const isOpen = openIndex === index;

                        return (
                            <div
                                className={isOpen ? "faq-item open" : "faq-item"}
                                key={item.question}
                            >
                                <button
                                    className="faq-question"
                                    aria-expanded={isOpen}
                                    aria-controls={`faq-panel-${index}`}
                                    onClick={() =>
                                        setOpenIndex(isOpen ? -1 : index)
                                    }
                                >
                                    <span>{item.question}</span>

                                    <span className="faq-icon">
                                        <ChevronDown size={18} />
                                    </span>
                                </button>

                                <div className="faq-panel" id={`faq-panel-${index}`}>
                                    <div>
                                        <p>{item.answer}</p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

            </div>

        </section>
    );
}


/* =========================================================
   MAIN LANDING PAGE
   The wrapper carries data-theme, so the colours below it
   follow the chosen theme.
========================================================= */

export default function LandingPage() {
    const { theme } = useTheme();

    return (
        <div className="landing-page" data-theme={theme}>

            <Navbar />


            {/* HERO */}

            <section className="hero" id="home">

                <div className="hero-inner">

                    <h1 className="hero-title">
                        <span className="hero-title-light">
                            Understand CPU Scheduling
                        </span>

                        <strong className="hero-title-bold">
                            Visualize Every Process
                        </strong>
                    </h1>

                    <div className="hero-stage">

                        <p className="hero-note hero-note-left">
                            Unlocking A Clear View Of How The CPU Decides
                            What Runs Next
                        </p>

                        <WireSphere />

                        <p className="hero-note hero-note-right">
                            Bridging Process Queues And Time Quantums For
                            Smarter, Fairer Scheduling
                        </p>

                    </div>

                    <div className="hero-bottom">

                        <div className="hero-bottom-left">
                            <a
                                href="#simulator"
                                className="play-button"
                                aria-label="Open the simulator preview"
                            >
                                <Play size={18} />
                            </a>

                            <a href="#simulator" className="pill pill-outline">
                                Explore The Preview
                            </a>

                            <Link to="/signup" className="pill pill-ghost">
                                Get Started
                            </Link>
                        </div>

                        <a href="#algorithms" className="hero-link">
                            Explore All Algorithms
                            <ArrowRight size={22} />
                        </a>

                    </div>

                </div>

            </section>

            <Marquee />


            {/* LIVE SIMULATOR */}

            <section className="section section-alt" id="simulator">

                <div className="container">

                    <SectionHead
                        light="Pick An Algorithm And"
                        bold="Watch It Schedule"
                        text="This preview runs a real scheduling engine on four sample processes. Switch algorithms to see the execution order and metrics change."
                    />

                    <Simulator />

                </div>

            </section>


            {/* FEATURES */}

            <section className="section" id="features">

                <div className="container">

                    <SectionHead
                        light="Powerful Features"
                        bold="Just For You"
                        text="Everything you need to enter a workload, run it, and understand the result."
                    />

                    <Features />

                </div>

            </section>


            {/* WORKFLOW */}

            <section className="section section-alt" id="workflow">

                <div className="container">

                    <SectionHead
                        light="From Process Input To"
                        bold="Clear Results In Four Steps"
                        text="The same flow every time, whichever algorithm you choose."
                    />

                    <ol className="steps">
                        {workflowSteps.map((step, index) => {
                            const Icon = step.icon;

                            return (
                                <li className="step" key={step.title}>
                                    <span className="step-index">
                                        0{index + 1}
                                    </span>

                                    <Icon size={24} />

                                    <h3>{step.title}</h3>
                                    <p>{step.text}</p>
                                </li>
                            );
                        })}
                    </ol>

                </div>

            </section>


            {/* ALGORITHMS */}

            <section className="section" id="algorithms">

                <div className="container">

                    <SectionHead
                        light="Many Strategies, Each With"
                        bold="A Different Trade-Off"
                        text="No single algorithm wins on every workload. Here is how some of them differ."
                    />

                    <div className="table-scroll">
                        <table className="algo-table">
                            <thead>
                                <tr>
                                    <th>Algorithm</th>
                                    <th>How It Chooses</th>
                                    <th>Preemptive</th>
                                    <th>Best Suited To</th>
                                    <th>Watch Out For</th>
                                </tr>
                            </thead>

                            <tbody>
                                {RESULTS.map((algorithm) => (
                                    <tr key={algorithm.key}>
                                        <td>
                                            <strong>{algorithm.name}</strong>
                                            <span>{algorithm.short}</span>
                                        </td>
                                        <td>{algorithm.rule}</td>
                                        <td>{algorithm.preemptive ? "Yes" : "No"}</td>
                                        <td>{algorithm.bestFor}</td>
                                        <td>{algorithm.watchOut}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <p className="algo-note">
                        SRTF is the preemptive version of SJF. The full
                        simulator adds more, such as preemptive priority and
                        multilevel queues, in both preemptive and non-preemptive
                        forms.
                    </p>

                </div>

            </section>


            {/* ANALYTICS */}

            <section className="section section-alt" id="analytics">

                <div className="container analytics-grid">

                    <div className="analytics-copy">

                        <h2>
                            <span className="title-light">
                                Compare Algorithms On
                            </span>
                            <span className="title-bold">
                                The Same Workload
                            </span>
                        </h2>

                        <p>
                            Run one set of processes through many algorithms and
                            see which one keeps waiting and turnaround times
                            lowest.
                        </p>

                        <ul className="analytics-list">
                            <li>
                                <strong>Average Waiting Time</strong>
                                <span>How long processes sit in the ready queue.</span>
                            </li>

                            <li>
                                <strong>Average Turnaround Time</strong>
                                <span>Total time from arrival to completion.</span>
                            </li>

                            <li>
                                <strong>Response Time And CPU Utilization</strong>
                                <span>How quickly each process starts and how busy the CPU stays.</span>
                            </li>
                        </ul>

                        <Link to="/signup" className="text-link">
                            Create Your Own Comparison
                        </Link>

                    </div>

                    <CompareChart />

                </div>

            </section>


            {/* GALLERY */}

            <Gallery />


            {/* FAQ */}

            <Faq />


            {/* CALL TO ACTION */}

            <section className="cta-section">

                <div className="container">

                    <div className="cta-box">

                        <h2>
                            <span className="title-light">
                                Run Your Own
                            </span>
                            <span className="title-bold">
                                Scheduling Simulation
                            </span>
                        </h2>

                        <p>
                            Create an account, add your processes, and compare
                            the algorithms in minutes.
                        </p>

                        <div className="cta-actions">
                            <Link to="/signup" className="pill pill-solid">
                                Get Started
                            </Link>

                            <a href="#simulator" className="pill pill-outline">
                                Explore The Preview
                            </a>
                        </div>

                    </div>

                </div>

            </section>


            {/* FOOTER */}

            <footer className="footer">

                <div className="container">

                    <div className="footer-main">

                        <div className="footer-brand">
                            <Brand />

                            <p>
                                A CPU scheduling simulator that makes operating
                                system concepts easier to explore and understand.
                            </p>
                        </div>

                        <div className="footer-col">
                            <h4>Platform</h4>
                            <a href="#simulator">Simulator</a>
                            <a href="#features">Features</a>
                            <a href="#workflow">How It Works</a>
                            <a href="#algorithms">Algorithms</a>
                        </div>

                        <div className="footer-col">
                            <h4>Account</h4>
                            <a href="#analytics">Analytics</a>
                            <a href="#gallery">Gallery</a>
                            <a href="#faq">FAQ</a>
                            <Link to="/login">Log In</Link>
                            <Link to="/signup">Get Started</Link>
                        </div>

                    </div>

                    <div className="footer-bottom">
                        <span>
                            © {new Date().getFullYear()} Schedulify. All rights reserved.
                        </span>

                        <span>CPU Scheduling Simulator</span>
                    </div>

                </div>

                <div className="footer-word" aria-hidden="true">
                    schedulify
                </div>

            </footer>

        </div>
    );
}