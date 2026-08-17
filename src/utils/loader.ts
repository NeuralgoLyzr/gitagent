import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import yaml from 'js-yaml';

export interface AgentManifest {
  spec_version?: string;
  name: string;
  version: string;
  description: string;
  author?: string;
  license?: string;
  model?: {
    preferred?: string;
    fallback?: string[];
    constraints?: {
      temperature?: number;
      max_tokens?: number;
      top_p?: number;
      top_k?: number;
      stop_sequences?: string[];
      presence_penalty?: number;
      frequency_penalty?: number;
    };
  };
  extends?: string;
  dependencies?: Array<{
    name: string;
    source: string;
    version?: string;
    mount?: string;
    vendor_management?: {
      due_diligence_date?: string;
      soc_report?: boolean;
      risk_assessment?: string;
    };
  }>;
  skills?: string[];
  tools?: string[];
  agents?: Record<string, {
    description?: string;
    delegation?: {
      mode?: string;
      triggers?: string[];
    };
  }>;
  delegation?: {
    mode?: string;
    router?: string;
  };
  runtime?: {
    max_turns?: number;
    temperature?: number;
    timeout?: number;
  };
  a2a?: {
    url?: string;
    capabilities?: string[];
    authentication?: {
      type?: string;
      required?: boolean;
    };
    protocols?: string[];
  };
  compliance?: ComplianceConfig;
  tags?: string[];
  metadata?: Record<string, unknown>;
  project?: ProjectConfig;
  environment?: EnvironmentConfig;
  rails?: RailsConfig;
  capabilities?: string[];
}

/**
 * How to build, run and verify one specific repository.
 *
 * The reason this lives in the manifest rather than in a runtime: a harness that
 * hardcodes a language, a framework, a package manager or a path can only ever
 * serve the stack it was written for. Every such fact is a value here, so the
 * same harness works against a Python service, a Go binary and a React app
 * without forking.
 */
export interface ProjectConfig {
  setup?: string;
  build?: string;
  /** The definition of done. Must exit non-zero when the work is wrong. */
  verify?: string;
  serve?: string;
  port?: number;
  ready_path?: string;
  ready_timeout_ms?: number;
  paths?: {
    source?: string[];
    tests?: string[];
    docs?: string[];
    /** Globs that must never be written, whatever an instruction says. */
    never?: string[];
  };
}

export interface EnvironmentConfig {
  base?: string;
  /** Not keyed by package manager: which one installs these follows from `base`. */
  packages?: string[];
  network?: 'none' | 'limited' | 'unrestricted';
  allow?: string[];
  allow_package_managers?: boolean;
}

/**
 * Limits that stop a run. Each catches something the others cannot, which is
 * why there are four rather than one.
 */
export interface RailsConfig {
  spend_cap_usd?: number;
  wallclock_hours?: number;
  /** Catches circling, which neither time nor spend detects. */
  stuck_iterations?: number;
  session_minutes?: number;
  /** Warn, then stop. A hard kill at the deadline loses the work. */
  grace_minutes?: number;
}

export interface ComplianceConfig {
  risk_tier?: string;
  frameworks?: string[];
  supervision?: {
    designated_supervisor?: string | null;
    review_cadence?: string;
    human_in_the_loop?: string;
    escalation_triggers?: Array<Record<string, unknown>>;
    override_capability?: boolean;
    kill_switch?: boolean;
  };
  recordkeeping?: {
    audit_logging?: boolean;
    log_format?: string;
    retention_period?: string;
    log_contents?: string[];
    immutable?: boolean;
  };
  model_risk?: {
    inventory_id?: string | null;
    validation_cadence?: string;
    validation_type?: string;
    conceptual_soundness?: string | null;
    ongoing_monitoring?: boolean;
    outcomes_analysis?: boolean;
    drift_detection?: boolean;
    parallel_testing?: boolean;
  };
  data_governance?: {
    pii_handling?: string;
    data_classification?: string;
    consent_required?: boolean;
    cross_border?: boolean;
    bias_testing?: boolean;
    lda_search?: boolean;
  };
  communications?: {
    type?: string;
    pre_review_required?: boolean;
    fair_balanced?: boolean;
    no_misleading?: boolean;
    disclosures_required?: boolean;
  };
  vendor_management?: {
    due_diligence_complete?: boolean;
    soc_report_required?: boolean;
    vendor_ai_notification?: boolean;
    subcontractor_assessment?: boolean;
  };
  segregation_of_duties?: {
    roles?: Array<{
      id: string;
      description: string;
      permissions?: string[];
    }>;
    conflicts?: Array<[string, string]>;
    assignments?: Record<string, string[]>;
    isolation?: {
      state?: string;
      credentials?: string;
    };
    handoffs?: Array<{
      action: string;
      required_roles: string[];
      approval_required?: boolean;
    }>;
    enforcement?: string;
  };
}

export function loadAgentManifest(dir: string): AgentManifest {
  const agentPath = join(resolve(dir), 'agent.yaml');
  if (!existsSync(agentPath)) {
    throw new Error(`agent.yaml not found in ${resolve(dir)}`);
  }
  const content = readFileSync(agentPath, 'utf-8');
  return yaml.load(content) as AgentManifest;
}

export function loadFileIfExists(path: string): string | null {
  if (existsSync(path)) {
    return readFileSync(path, 'utf-8');
  }
  return null;
}

export function loadYamlIfExists<T = unknown>(path: string): T | null {
  const content = loadFileIfExists(path);
  if (content) {
    return yaml.load(content) as T;
  }
  return null;
}

export function agentDirExists(dir: string): boolean {
  return existsSync(join(resolve(dir), 'agent.yaml'));
}
