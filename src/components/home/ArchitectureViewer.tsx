"use client";

import React, { useState } from "react";
import { Server, Database, ShieldCheck, Globe, Cpu, Workflow, ArrowRight } from "lucide-react";

interface LayerDetail {
  name: string;
  tag: string;
  protocol: string;
  detail: string;
  security: string;
}

interface SystemArchitecture {
  id: "web" | "cloud" | "ai";
  title: "Full-Stack Platforms" | "Cloud Backends" | "Enterprise AI Pipelines";
  shortName: string;
  summary: string;
  layers: LayerDetail[];
}

const SYSTEMS: SystemArchitecture[] = [
  {
    id: "web",
    title: "Full-Stack Platforms",
    shortName: "Platforms",
    summary:
      "Enterprise architecture decoupling public marketing, customer milestone portal, and founder operations through secure boundaries.",
    layers: [
      {
        name: "Experience & Edge",
        tag: "Tier 1: Ingress",
        protocol: "HTTP/3 + TLS 1.3",
        detail:
          "Next.js 16 App Router with Turbopack, static page caching at edge, and WCAG 2.1 AA accessible component primitives.",
        security: "Content Security Policy + HttpOnly Lax Session Cookies",
      },
      {
        name: "Application & RBAC",
        tag: "Tier 2: Logic",
        protocol: "Next.js Server Actions / API",
        detail:
          "Granular 6-role permission checks (CEO, Devs, Designers, Clients), Zod request schema validation, and sliding-window rate limiting.",
        security: "Constant-time scrypt authentication + CSRF defense",
      },
      {
        name: "State & Vault",
        tag: "Tier 3: Storage",
        protocol: "ANSI SQLite (WAL Mode)",
        detail:
          "Embedded transactional SQLite with 5000ms busy_timeout, programmatic schema_migrations tracking, and AES-256 document vault.",
        security: "Zero credential exposure + Role-isolated document ACLs",
      },
      {
        name: "Customer Ecosystem",
        tag: "Tier 4: Delivery",
        protocol: "Asynchronous Webhooks",
        detail:
          "Interactive milestone verification, structured scope revision engine, and developer sandbox keys (eag_test_...).",
        security: "HMAC-SHA256 signature verification on all events",
      },
    ],
  },
  {
    id: "ai",
    title: "Enterprise AI Pipelines",
    shortName: "AI Pipelines",
    summary:
      "Sovereign automated cognitive pipelines combining structured technical ingestion, machine-assisted scoping, and human-in-the-loop review.",
    layers: [
      {
        name: "Ingest Gateway",
        tag: "Tier 1: Intake",
        protocol: "gRPC / REST",
        detail:
          "Multi-format project brief ingestion (DOCX, Markdown, Figma JSON) with schema validation and sanitization.",
        security: "Anti-bot honeypots + Payload boundary enforcement",
      },
      {
        name: "Cognitive Analysis",
        tag: "Tier 2: Reasoning",
        protocol: "Neural Inference API",
        detail:
          "Automated complexity decomposition, milestone requirement mapping, and computational time-budget estimation.",
        security: "Isolated sandbox execution + Zero training data retention",
      },
      {
        name: "Human Verification",
        tag: "Tier 3: Quality Gate",
        protocol: "Internal Review Bus",
        detail:
          "Mandatory founding engineer inspection and approval before any AI-generated deliverable is published to customer portal.",
        security: "Cryptographic sign-off audit trail by team lead",
      },
      {
        name: "Milestone Release",
        tag: "Tier 4: Handoff",
        protocol: "Encrypted Dispatch",
        detail:
          "Deliverable notification dispatch to client portal with structured acceptance criteria and change-request options.",
        security: "Milestone-gated release authorization",
      },
    ],
  },
  {
    id: "cloud",
    title: "Cloud Backends",
    shortName: "Cloud Systems",
    summary:
      "Target high-availability cloud topology for resilient regional deployments with localized Ethiopian data sovereignty.",
    layers: [
      {
        name: "Anycast Edge",
        tag: "Tier 1: Routing",
        protocol: "BGP Anycast Routing",
        detail:
          "Geo-distributed edge termination in Addis Ababa with low-latency DNS resolution and automated DDoS mitigation.",
        security: "Strict rate limiting + Web Application Firewall (WAF)",
      },
      {
        name: "Microservice Core",
        tag: "Tier 2: Compute",
        protocol: "Containerized Services",
        detail:
          "Stateless service pods running authentication, inquiry processing, audit recording, and project telemetry.",
        security: "mTLS inter-service encryption + ephemeral tokens",
      },
      {
        name: "Resilience Engine",
        tag: "Tier 3: Persistence",
        protocol: "WAL Stream Replicator",
        detail:
          "Continuous Write-Ahead Log replication to secondary hot-standby nodes with automated failover detection under 3 seconds.",
        security: "Encrypted at rest (AES-256-GCM) + Immutable audit log",
      },
      {
        name: "Ecosystem Gateways",
        tag: "Tier 4: Integrations",
        protocol: "External Provider APIs",
        detail:
          "Compliant Ethiopian payment gateways (Telebirr, CBE Birr, Chapa) and transactional notification relays.",
        security: "PCI-DSS compliant proxying + Tokenized credentials",
      },
    ],
  },
];

export function ArchitectureViewer() {
  const [activeId, setActiveId] = useState<"web" | "cloud" | "ai">("web");
  const [selectedLayer, setSelectedLayer] = useState<number>(0);
  const [simulatingPulse, setSimulatingPulse] = useState<boolean>(false);

  const activeSystem = SYSTEMS.find((s) => s.id === activeId) || SYSTEMS[0];
  const activeDetail = activeSystem.layers[selectedLayer] || activeSystem.layers[0];

  function triggerDataPulse() {
    if (simulatingPulse) return;
    setSimulatingPulse(true);
    let step = 0;
    const interval = setInterval(() => {
      step += 1;
      if (step < 4) {
        setSelectedLayer(step);
      } else {
        clearInterval(interval);
        setSimulatingPulse(false);
      }
    }, 600);
  }

  const icons = [Globe, Server, Database, ShieldCheck];

  return (
    <div className="mt-8 rounded-2xl border border-[var(--color-brown-gold)]/25 bg-gradient-to-b from-[#180e05] to-[#120a03] p-5 md:p-7 text-white shadow-2xl">
      {/* Header & Title */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-[var(--color-brown-gold)] animate-pulse" />
            <p className="text-[11px] font-mono font-semibold tracking-[0.18em] text-[var(--color-brown-gold)] uppercase">
              Interactive Architecture Canvas
            </p>
          </div>
          <h4 className="mt-1 text-xl font-bold tracking-tight text-white md:text-2xl font-display">
            Multi-Tier Technical Architecture
          </h4>
        </div>

        <button
          type="button"
          onClick={triggerDataPulse}
          disabled={simulatingPulse}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-[var(--color-brown-gold)]/40 bg-[var(--color-brown-gold)]/20 px-3 py-1.5 text-xs font-semibold text-[var(--color-pale-gold)] hover:bg-[var(--color-brown-gold)]/30 transition-all disabled:opacity-50"
        >
          <Cpu className="h-3.5 w-3.5 text-[var(--color-brown-gold)]" />
          {simulatingPulse ? "Transmitting Packet..." : "Simulate Data Flow"}
        </button>
      </div>

      {/* Switchable Architecture Systems Tabs */}
      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Architecture systems">
        {SYSTEMS.map((sys) => {
          const isSelected = sys.id === activeId;
          return (
            <button
              key={sys.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setActiveId(sys.id);
                setSelectedLayer(0);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                isSelected
                  ? "bg-[var(--color-brown-gold)] text-white shadow-md shadow-amber-900/40"
                  : "bg-white/5 text-[var(--color-soft-sand)] hover:bg-white/10"
              }`}
            >
              {sys.title}
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-xs leading-relaxed text-[var(--color-soft-sand)]/80">
        {activeSystem.summary}
      </p>

      {/* Interactive Vector Architecture Canvas */}
      <div className="relative mt-6 rounded-xl border border-white/10 bg-black/40 p-4 md:p-6 overflow-hidden">
        {/* Monospace Circuit Background Grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(234, 220, 203, 0.4) 1px, transparent 0)",
            backgroundSize: "20px 20px",
          }}
          aria-hidden="true"
        />

        {/* Dynamic Multi-Tier Canvas with Vector Connectors */}
        <div className="relative z-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {activeSystem.layers.map((layer, idx) => {
            const isSelected = selectedLayer === idx;
            const Icon = icons[idx] || Workflow;

            return (
              <div key={layer.name} className="relative group">
                <button
                  type="button"
                  onClick={() => setSelectedLayer(idx)}
                  className={`w-full text-left rounded-xl border p-4 transition-all relative ${
                    isSelected
                      ? "border-[var(--color-brown-gold)] bg-[var(--color-brown-gold)]/20 shadow-lg shadow-amber-950/40 scale-[1.02]"
                      : "border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/8"
                  }`}
                >
                  {/* Status Indicator */}
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-[var(--color-brown-gold)]">{layer.tag}</span>
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-stone-300">
                      0{idx + 1}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-2.5">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        isSelected
                          ? "bg-[var(--color-brown-gold)] text-white"
                          : "bg-white/10 text-[var(--color-soft-sand)]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="text-sm font-bold text-white leading-tight">
                      {layer.name}
                    </span>
                  </div>

                  <div className="mt-3 border-t border-white/10 pt-2 text-[10px] font-mono text-[var(--color-soft-sand)]/70">
                    {layer.protocol}
                  </div>
                </button>

                {/* Connection Vector Arrow (Desktop) */}
                {idx < 3 && (
                  <div className="hidden lg:flex absolute top-1/2 -right-3 -translate-y-1/2 z-20 items-center pointer-events-none">
                    <div className="h-px w-3 bg-gradient-to-r from-[var(--color-brown-gold)] to-transparent" />
                    <ArrowRight className="h-3 w-3 -ml-1 text-[var(--color-brown-gold)] opacity-70 animate-pulse" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Animated Vector Data Pulse Stream */}
        <div className="mt-5 rounded-lg border border-[var(--color-brown-gold)]/30 bg-black/60 p-3 font-mono text-xs text-[var(--color-soft-sand)]">
          <div className="flex items-center justify-between text-[11px] border-b border-white/10 pb-2 mb-2">
            <span className="text-[var(--color-brown-gold)] font-bold">
              INSPECTED NODE: {activeDetail.tag} — {activeDetail.name}
            </span>
            <span className="text-emerald-400 text-[10px] flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
              VECTOR_CONNECTED
            </span>
          </div>

          <p className="text-xs text-white/90 leading-relaxed font-sans">{activeDetail.detail}</p>

          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px]">
            <div className="rounded bg-white/5 p-2">
              <span className="text-[var(--color-muted-brown)] block">Security Isolation:</span>
              <span className="text-[var(--color-pale-gold)]">{activeDetail.security}</span>
            </div>
            <div className="rounded bg-white/5 p-2">
              <span className="text-[var(--color-muted-brown)] block">Protocol Contract:</span>
              <span className="text-emerald-300">{activeDetail.protocol}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
