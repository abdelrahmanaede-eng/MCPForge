import type { Locale } from './types';

export interface Translations {
  brand: string;
  creator: {
    name: string;
    email: string;
    builtBy: string;
    ownedBy: string;
    contact: string;
    rights: string;
  };
  nav: {
    howItWorks: string;
    security: string;
    docs: string;
    dashboard: string;
    openWorkspace: string;
  };
  landing: {
    eyebrow: string;
    heroTitle: string;
    heroSubtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
    featureStripStdio: string;
    featureStripNoSecrets: string;
    previewRuntime: string;
    previewReadOnly: string;
    previewWriteDisabled: string;
    previewDeleteDisabled: string;
    previewNote: string;
    metrics: {
      steps: string;
      providers: string;
      auth: string;
      clients: string;
    };
    howTitle: string;
    howSubtitle: string;
    howSteps: Array<{ num: string; title: string; desc: string }>;
    featuresTitle: string;
    feat1Title: string;
    feat1Desc: string;
    feat2Title: string;
    feat2Desc: string;
    feat3Title: string;
    feat3Desc: string;
    securityTitle: string;
    securityPoints: string[];
    clientsTitle: string;
    clientsSubtitle: string;
    clientItems: Array<{ name: string; format: string }>;
    footerLicense: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    newProject: string;
    recentProjects: string;
    providers: string;
    providersHint: string;
    configuration: string;
    docs: string;
    noProjects: string;
    noProjectsHint: string;
    noMatches: string;
    noMatchesHint: string;
    searchPlaceholder: string;
    filterAll: string;
    statusDraft: string;
    statusAnalyzed: string;
    statusGenerated: string;
    statusExported: string;
    colProject: string;
    colAuth: string;
    colEndpoints: string;
    colEnabledTools: string;
    colState: string;
    colActions: string;
    deleteProject: string;
    confirmDelete: string;
    duplicateProject: string;
    exportJson: string;
    importJson: string;
    importSuccess: string;
    importError: string;
    duplicateSuccess: string;
    deleteSuccess: string;
    openProject: string;
    exportedLabel: string;
    endpointLabel: string;
    toolLabel: string;
    enabledLabel: string;
    platformConfigured: string;
    byokOrDeterministic: string;
    rateLimiterExternal: string;
    rateLimiterMemory: string;
    rateLimiterPrefix: string;
    passcodeProtected: string;
    standaloneTitle: string;
    standaloneDescPrefix: string;
    standaloneDescSuffix: string;
    readGuide: string;
  };
  config: {
    title: string;
    subtitle: string;
    clearAll: string;
    confirmClear: string;
    clearedNotice: string;
    privacyTitle: string;
    privacyDesc: string;
    defaultProviderLabel: string;
    autoOption: string;
    deterministicOption: string;
    noneAddedHint: string;
    keysReadyHint: string;
    ownKeysOnlyLabel: string;
    ownKeysOnlyDesc: string;
    userKeyActive: string;
    platformFallback: string;
    notConfigured: string;
    getKey: string;
    apiKeyLabel: string;
    modelLabel: string;
    remove: string;
    testKey: string;
    testing: string;
    connected: string;
    testFailed: string;
    showKey: string;
    hideKey: string;
    providerDescriptions: {
      gemini: string;
      groq: string;
      openrouter: string;
    };
  };
  docs: {
    eyebrow: string;
    title: string;
    subtitle: string;
    s1Title: string;
    s1P1: string;
    s1P2: string;
    s2Title: string;
    s3Title: string;
    s3Items: string[];
    s4Title: string;
    s4Body: string;
    copyCommands: string;
  };
  wizard: {
    steps: string[];
    stepCounter: string;
    back: string;
    next: string;
    saveDraft: string;
    saved: string;
    quickGenerate: string;
    quickGenerateHint: string;
    step1Title: string;
    step2Title: string;
    step3Title: string;
    step4Title: string;
    step5Title: string;
    step6Title: string;
    step7Title: string;
    step8Title: string;
    step9Title: string;
    exportButton: string;
    generateButton: string;
    analyzeButton: string;
    import: {
      sampleTitle: string;
      tabUpload: string;
      tabPaste: string;
      tabUrl: string;
      tabManual: string;
      uploadTitle: string;
      uploadDropActive: string;
      uploadHint: string;
      fileTooLarge: string;
      parseButton: string;
      parsing: string;
      urlLabel: string;
      fetchButton: string;
      fetching: string;
      urlSecurityNote: string;
      urlRequired: string;
      manualTitleLabel: string;
      manualBaseUrlLabel: string;
      endpointSummaryPlaceholder: string;
      addEndpoint: string;
      removeEndpoint: string;
      buildManual: string;
      building: string;
      loadedPrefix: string;
      endpointsCount: string;
      sourceLabel: string;
      baseUrlPending: string;
    };
    settings: {
      projectName: string;
      apiName: string;
      apiDescription: string;
      baseUrl: string;
      serverName: string;
      packageName: string;
      apiVersion: string;
      timeout: string;
      transport: string;
      transportStdio: string;
      transportBoth: string;
      transportHttp: string;
      tenantId: string;
      notes: string;
      notesPlaceholder: string;
    };
    auth: {
      notice: string;
      headerName: string;
      queryName: string;
      oauthTokenUrl: string;
      oauthScopes: string;
      envPrefix: string;
      options: Record<
        'none' | 'bearer' | 'api_key_header' | 'api_key_query' | 'basic' | 'oauth2_client_credentials',
        { title: string; desc: string }
      >;
    };
    provider: {
      notice: string;
      activeKeysPrefix: string;
      noKeysYet: string;
      ownKeysOn: string;
      platformFallbackOn: string;
      openConfig: string;
      statusYourKey: string;
      statusPlatform: string;
      statusAddConfig: string;
      statusByokReq: string;
      statusReadyKeys: string;
      statusPlatformReady: string;
      statusDetFallback: string;
      statusAlways: string;
      autoTitleOwn: string;
      autoTitleAll: string;
      autoDescOwn: string;
      autoDescAll: string;
      geminiDesc: string;
      groqDesc: string;
      openrouterDesc: string;
      detTitle: string;
      detDesc: string;
      overrideKeyLabel: string;
      overrideKeyHasConfig: string;
      overrideKeyEmpty: string;
      overrideModelLabel: string;
      overrideModelPlaceholder: string;
      passcodeLabel: string;
      analyzing: string;
      runDet: string;
      runAi: string;
    };
    analysis: {
      analyzerLabel: string;
      fallbackActivated: string;
      total: string;
      putPatch: string;
      destructive: string;
      tags: string;
      missingDesc: string;
      incompleteSchemas: string;
      requiresReview: string;
      searchPlaceholder: string;
      all: string;
      noMatch: string;
      selectPrompt: string;
      authLabel: string;
      authRequired: string;
      authNone: string;
      paginationLabel: string;
      riskLabel: string;
      parameters: string;
      noParams: string;
    };
    tools: {
      all: string;
      enabledTab: string;
      readOnly: string;
      write: string;
      destructive: string;
      searchPlaceholder: string;
      enableAllRead: string;
      enableAll: string;
      disableAllWrites: string;
      disableAll: string;
      resetSafe: string;
      enabled: string;
      disabled: string;
      source: string;
      toolName: string;
      permission: string;
      description: string;
      optReadOnly: string;
      optWrite: string;
      optDestructive: string;
      optReview: string;
      destructiveWarn: string;
      writeWarn: string;
      accept: string;
      disable: string;
      revert: string;
      showSchema: string;
      hideSchema: string;
      noMatch: string;
    };
    generate: {
      intro: string;
      generating: string;
      regenerate: string;
      generate: string;
      filesTitle: string;
      emptyHint: string;
    };
    validation: {
      passed: string;
      warnings: string;
      errors: string;
      playgroundTitle: string;
      playgroundDesc: string;
      noEnabledTools: string;
      selectTool: string;
      validateBtn: string;
      outputLabel: string;
      outputPlaceholder: string;
      copyCurl: string;
      curlCopied: string;
      curlLabel: string;
    };
    export: {
      enabledTools: string;
      authLabel: string;
      zeroCreds: string;
      packaging: string;
      exportZip: string;
      connectTitle: string;
      connectNote: string;
      copyJson: string;
      nextSteps: string;
      copyCommands: string;
      exportSuccess: string;
    };
  };
  common: {
    lightMode: string;
    darkMode: string;
    language: string;
    cancel: string;
    reset: string;
    copy: string;
    copied: string;
    readOnly: string;
    write: string;
    destructive: string;
    requiresReview: string;
    close: string;
    openMenu: string;
  };
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  en: {
    brand: 'MCPForge',
    creator: {
      name: 'Abdelrahman Alaa eldeen',
      email: 'abdelrahman.ae.de@gmail.com',
      builtBy: 'Created & owned by',
      ownedBy: 'Owned & developed by Abdelrahman Alaa eldeen',
      contact: 'Contact',
      rights: 'All rights reserved.',
    },
    nav: {
      howItWorks: 'How it works',
      security: 'Security',
      docs: 'Docs',
      dashboard: 'Dashboard',
      openWorkspace: 'Open Workspace',
    },
    landing: {
      eyebrow: 'OpenAPI 3.x · Swagger 2.0 · Standalone Python FastMCP',
      heroTitle: 'Your REST API. Now MCP-Ready.',
      heroSubtitle:
        'Transform existing APIs into secure, AI-ready Python MCP servers in minutes. No manual MCP implementation required.',
      ctaPrimary: 'Create New Project',
      ctaSecondary: 'Explore Documentation',
      featureStripStdio: 'STDIO & Streamable HTTP',
      featureStripNoSecrets: 'Zero secrets in ZIP exports',
      previewRuntime: 'Python 3.11+ · uv',
      previewReadOnly: 'GET · read_only',
      previewWriteDisabled: 'POST · disabled',
      previewDeleteDisabled: 'DELETE · disabled',
      previewNote: 'Runs locally on your machine with no dependency on MCPForge being online.',
      metrics: {
        steps: 'Guided conversion steps',
        providers: 'AI providers plus deterministic mode',
        auth: 'Runtime auth adapter types',
        clients: 'MCP client config presets',
      },
      howTitle: 'From OpenAPI spec to standalone server',
      howSubtitle:
        'Deterministic parsing and code generation paired with structured AI tool naming. Your exported package runs locally with zero runtime dependency on MCPForge.',
      howSteps: [
        {
          num: '01',
          title: 'Import API Spec',
          desc: 'Upload OpenAPI JSON or YAML, import a public Swagger URL, or define endpoints manually.',
        },
        {
          num: '02',
          title: 'Analyze & Design',
          desc: 'Parse schemas deterministically, then let Gemini, Groq, or OpenRouter suggest agent-friendly names and groupings.',
        },
        {
          num: '03',
          title: 'Review Permissions',
          desc: 'Approve read-only tools first. Mutating and destructive endpoints stay disabled until explicitly enabled.',
        },
        {
          num: '04',
          title: 'Export & Run Locally',
          desc: 'Download a standalone Python FastMCP ZIP with tests, setup wizard, Dockerfile, and client configs.',
        },
      ],
      featuresTitle: 'Engineered for real business APIs',
      feat1Title: 'Deterministic code generation, separate from LLM reasoning',
      feat1Desc:
        'Models never emit executable Python code. OpenAPI specs are parsed deterministically into normalized endpoints, AI returns strictly validated JSON naming suggestions, and a deterministic template engine renders clean FastMCP, HTTPX, and Pydantic source files.',
      feat2Title: 'Provider-independent AI layer',
      feat2Desc:
        'Choose Google Gemini, Groq, OpenRouter, or deterministic mode. Bring your own keys (BYOK) ephemerally in memory with zero persistence.',
      feat3Title: 'Safe-by-default permissions',
      feat3Desc:
        'POST, PUT, PATCH, DELETE, and side-effect GET routes are classified conservatively and disabled until you explicitly approve them.',
      securityTitle: 'Security built into every generated tool',
      securityPoints: [
        'Strict host pinning prevents arbitrary destination URLs',
        'Private & loopback addresses blocked on remote URL imports',
        'Secret scanning gates every ZIP archive before download',
        'Non-idempotent write methods are never retried automatically',
        'API credentials are never sent to Gemini, Groq, or OpenRouter',
        'Local setup wizard writes .env with restrictive 0600 permissions',
      ],
      clientsTitle: 'Connect to the MCP client your team uses',
      clientsSubtitle:
        'MCPForge separates the AI provider used during analysis from the MCP host that runs your generated server locally.',
      clientItems: [
        { name: 'Claude Desktop', format: 'mcpServers · STDIO' },
        { name: 'Cursor', format: 'mcpServers · STDIO' },
        { name: 'VS Code (MCP)', format: 'servers · STDIO' },
        { name: 'Generic STDIO', format: 'uv run python -m' },
        { name: 'Streamable HTTP', format: '/mcp endpoint' },
      ],
      footerLicense: 'MCPForge · Personal & Proprietary Project',
    },
    dashboard: {
      title: 'Workspace',
      subtitle:
        'Non-sensitive project metadata is saved locally in your browser. API secrets and BYOK keys are never stored.',
      newProject: 'New Project',
      recentProjects: 'Recent Projects',
      providers: 'AI Providers',
      providersHint:
        'Users can add one or more personal AI keys in Configuration so shared platform quotas are not consumed.',
      configuration: 'Configuration',
      docs: 'Documentation',
      noProjects: 'No API projects yet',
      noProjectsHint:
        'Import an OpenAPI JSON/YAML spec, fetch a public Swagger URL, or define endpoints manually to generate your first MCP server.',
      noMatches: 'No matching projects',
      noMatchesHint: 'Try adjusting your search query or status filter.',
      searchPlaceholder: 'Search projects or server names...',
      filterAll: 'All',
      statusDraft: 'Draft',
      statusAnalyzed: 'Analyzed',
      statusGenerated: 'Generated',
      statusExported: 'Exported',
      colProject: 'Project',
      colAuth: 'Auth',
      colEndpoints: 'Endpoints',
      colEnabledTools: 'Enabled tools',
      colState: 'State',
      colActions: 'Actions',
      deleteProject: 'Delete',
      confirmDelete: 'Confirm?',
      duplicateProject: 'Duplicate',
      exportJson: 'Backup JSON',
      importJson: 'Import JSON',
      importSuccess: 'Project configuration imported.',
      importError: 'Invalid project backup JSON file.',
      duplicateSuccess: 'Project duplicated.',
      deleteSuccess: 'Project deleted.',
      openProject: 'Open',
      exportedLabel: 'Generated servers',
      endpointLabel: 'Endpoints',
      toolLabel: 'Tools',
      enabledLabel: 'Enabled',
      platformConfigured: 'Platform configured',
      byokOrDeterministic: 'Server-protected / BYOK',
      rateLimiterExternal: 'External Redis/Upstash',
      rateLimiterMemory: 'In-memory (single instance)',
      rateLimiterPrefix: 'Rate limiter backing:',
      passcodeProtected: 'Platform keys passcode-protected',
      standaloneTitle: 'Standalone runtime guarantee',
      standaloneDescPrefix: 'Exported Python MCP servers run locally via',
      standaloneDescSuffix:
        'and connect directly to your REST API. They do not call MCPForge and do not require an LLM provider key at runtime.',
      readGuide: 'Read deployment and client guide',
    },
    config: {
      title: 'Configuration',
      subtitle:
        'Add one or more of your own AI provider API keys (Gemini, Groq, or OpenRouter). Requests use your own keys first so shared platform quotas are never consumed.',
      clearAll: 'Clear all keys',
      confirmClear: 'Click again to clear',
      clearedNotice: 'All session keys cleared from memory.',
      privacyTitle: 'Session-only storage',
      privacyDesc:
        'Keys stay only in your browser tab memory while you work and are never saved to localStorage, database, logs, or exported ZIP files. Closing or refreshing the tab wipes them immediately.',
      defaultProviderLabel: 'Preferred analysis provider',
      autoOption: 'Automatic (routes across your added keys)',
      deterministicOption: 'Deterministic only (no AI calls)',
      noneAddedHint: 'Add 1 or more API keys below, or use deterministic mode.',
      keysReadyHint: 'personal key(s) ready in this session.',
      ownKeysOnlyLabel: 'Use only my own keys',
      ownKeysOnlyDesc:
        'Never fall back to shared platform keys if my configured keys fail or are empty.',
      userKeyActive: 'Your key active',
      platformFallback: 'Platform key available',
      notConfigured: 'Not added',
      getKey: 'Get key',
      apiKeyLabel: 'API Key',
      modelLabel: 'Model ID (optional)',
      remove: 'Remove',
      testKey: 'Test key',
      testing: 'Testing...',
      connected: 'Connected',
      testFailed: 'Key verification failed.',
      showKey: 'Show key',
      hideKey: 'Hide key',
      providerDescriptions: {
        gemini: 'Structured JSON output via Google GenAI Interactions API.',
        groq: 'High-speed OpenAI-compatible inference.',
        openrouter: 'Access multiple model providers with a single OpenAI-compatible key.',
      },
    },
    docs: {
      eyebrow: 'Technical Documentation',
      title: 'Converting a REST API to a standalone MCP server',
      subtitle:
        'Everything you need to know about MCPForge architecture, AI provider separation, local execution, client integration, and security safeguards.',
      s1Title: '1. AI Provider vs. MCP Client',
      s1P1: 'MCPForge uses an AI provider (Google Gemini, Groq, or OpenRouter) only at design time to analyze sanitized API metadata and suggest readable tool names and descriptions. You can also run in Deterministic mode with no AI key at all.',
      s1P2: 'The exported Python server is completely independent. When you connect it to Claude Desktop, Cursor, or VS Code, it talks directly to your REST API using your local .env credentials and requires no Gemini, Groq, or OpenRouter key.',
      s2Title: '2. Quickstart after downloading your ZIP',
      s3Title: '3. Security safeguards',
      s3Items: [
        'No credentials sent to LLMs: AI prompts receive only sanitized paths, summaries, tags, and parameter names.',
        'No arbitrary URL fetching: Remote OpenAPI URL imports block localhost, loopback, link-local, metadata endpoints, and private IP ranges, re-checking every redirect hop.',
        'Host-pinned generated client: Generated Python servers reject any path containing scheme prefixes or path traversal and pin requests strictly to API_BASE_URL.',
        'Conservative mutation defaults: POST, PUT, PATCH, DELETE, and side-effect GET endpoints are disabled by default and never retried automatically.',
        'Secret-scan export gate: Every ZIP download is scanned for credential patterns and non-empty secret assignments before streaming.',
        'Private internal APIs: Upload your OpenAPI JSON or YAML file directly instead of pasting an internal URL.',
      ],
      s4Title: '4. Client configuration format differences',
      s4Body:
        'Claude Desktop (claude_desktop_config.json) and Cursor (.cursor/mcp.json) expect a top-level "mcpServers" key. Native VS Code MCP (.vscode/mcp.json) expects a top-level "servers" key with "type": "stdio". Step 9 generates exact copyable snippets for each.',
      copyCommands: 'Copy commands',
    },
    wizard: {
      steps: [
        'API Import',
        'Configuration',
        'Authentication',
        'AI Provider',
        'API Analysis',
        'Tool Design',
        'Generation',
        'Validation',
        'Export',
      ],
      stepCounter: 'Step',
      back: 'Back',
      next: 'Continue',
      saveDraft: 'Save project',
      saved: 'Project saved',
      quickGenerate: 'Skip to Generate',
      quickGenerateHint: 'Fast path: generate safe read-only MCP tools immediately',
      step1Title: 'Import your REST API specification',
      step2Title: 'Configure server and API settings',
      step3Title: 'Configure runtime authentication',
      step4Title: 'Choose AI analysis provider',
      step5Title: 'API analysis and endpoint explorer',
      step6Title: 'Review and approve MCP tools',
      step7Title: 'Generate standalone Python MCP server',
      step8Title: 'Validation checks and tool playground',
      step9Title: 'Export package and client setup',
      exportButton: 'Export MCP Server (.zip)',
      generateButton: 'Generate MCP Server',
      analyzeButton: 'Analyze with AI',
      import: {
        sampleTitle: 'Quick start with a sample specification',
        tabUpload: 'Upload file',
        tabPaste: 'Paste JSON / YAML',
        tabUrl: 'Import URL',
        tabManual: 'Manual endpoints',
        uploadTitle: 'Drop or select an OpenAPI 3.x / Swagger 2.0 file (.json, .yaml, .yml)',
        uploadDropActive: 'Release to parse your specification file',
        uploadHint: 'Maximum file size 5 MB. For private/internal company APIs, upload your spec directly here.',
        fileTooLarge: 'File exceeds the 5 MB limit.',
        parseButton: 'Parse Specification',
        parsing: 'Parsing...',
        urlLabel: 'Public OpenAPI / Swagger JSON or YAML URL',
        fetchButton: 'Fetch & Parse',
        fetching: 'Importing...',
        urlSecurityNote:
          'Security notice: localhost, private IP ranges, and cloud metadata addresses are blocked. For internal company APIs, use file upload instead.',
        urlRequired: 'Enter an HTTP or HTTPS OpenAPI specification URL.',
        manualTitleLabel: 'API Title',
        manualBaseUrlLabel: 'Base URL',
        endpointSummaryPlaceholder: 'Endpoint summary',
        addEndpoint: 'Add endpoint',
        removeEndpoint: 'Remove endpoint',
        buildManual: 'Use these endpoints',
        building: 'Building...',
        loadedPrefix: 'Loaded:',
        endpointsCount: 'endpoints',
        sourceLabel: 'Source:',
        baseUrlPending: 'Base URL pending Step 2',
      },
      settings: {
        projectName: 'Project Name',
        apiName: 'API Name',
        apiDescription: 'API Description',
        baseUrl: 'API Base URL (pinned at runtime in generated Python server)',
        serverName: 'Generated Server Name',
        packageName: 'Python Package Name',
        apiVersion: 'API Version',
        timeout: 'HTTP Timeout (seconds)',
        transport: 'Transport Mode',
        transportStdio: 'STDIO (recommended for local clients)',
        transportBoth: 'STDIO + optional Streamable HTTP',
        transportHttp: 'Streamable HTTP only',
        tenantId: 'Tenant ID (optional, non-secret)',
        notes: 'API Notes / Restrictions (optional)',
        notesPlaceholder: 'Internal notes, rate limits, or operational restrictions...',
      },
      auth: {
        notice:
          'Never enter real passwords, tokens, or API keys here. MCPForge generates empty placeholders in .env.example and an interactive setup_wizard.py so secrets stay strictly on your own machine.',
        headerName: 'Header Name',
        queryName: 'Query Parameter Name',
        oauthTokenUrl: 'OAuth2 Token URL (non-secret)',
        oauthScopes: 'Scopes (space separated, optional)',
        envPrefix: 'env:',
        options: {
          none: { title: 'No authentication', desc: 'Public read-only APIs requiring no credentials.' },
          bearer: { title: 'Bearer Token / JWT', desc: 'Sends Authorization: Bearer <API_TOKEN>.' },
          api_key_header: { title: 'API Key in Header', desc: 'Sends custom header such as X-API-Key.' },
          api_key_query: { title: 'API Key in Query', desc: 'Appends key query parameter to requests.' },
          basic: { title: 'Basic Authentication', desc: 'Encodes username and password via Authorization: Basic.' },
          oauth2_client_credentials: {
            title: 'OAuth2 Client Credentials',
            desc: 'Fetches & caches bearer tokens from token endpoint.',
          },
        },
      },
      provider: {
        notice:
          'AI receives only sanitized API metadata (paths, summaries, tags, parameter names). Your business API credentials are never sent to any AI provider, and optional BYOK keys remain only in memory.',
        activeKeysPrefix: 'Active personal keys:',
        noKeysYet: 'No personal keys added in Configuration yet.',
        ownKeysOn: 'Own keys only mode is enabled.',
        platformFallbackOn: 'Platform fallback is allowed when configured.',
        openConfig: 'Open Configuration',
        statusYourKey: 'Your key active',
        statusPlatform: 'Protected / BYOK',
        statusAddConfig: 'Add in Configuration',
        statusByokReq: 'BYOK required',
        statusReadyKeys: 'key(s) ready',
        statusPlatformReady: 'Platform ready',
        statusDetFallback: 'Deterministic fallback',
        statusAlways: 'Always available',
        autoTitleOwn: 'Automatic (Your Keys)',
        autoTitleAll: 'Automatic / Platform Default',
        autoDescOwn:
          'Routes across your personal keys from Configuration with transient-error fallback, or falls back cleanly to deterministic mode.',
        autoDescAll:
          'Routes across your added keys first, then available platform providers, or falls back cleanly to deterministic mode.',
        geminiDesc: 'Uses @google/genai structured JSON output for schema-validated tool naming and analysis.',
        groqDesc: 'OpenAI-compatible fast inference using configurable GROQ_MODEL.',
        openrouterDesc: 'OpenAI-compatible gateway supporting configurable OPENROUTER_MODEL IDs.',
        detTitle: 'Deterministic Only (No AI)',
        detDesc:
          'Generates MCP tools strictly from OpenAPI operation IDs, summaries, and schemas without calling any external LLM.',
        overrideKeyLabel: 'One-time API Key Override (optional, ephemeral — never saved)',
        overrideKeyHasConfig: 'Leave blank to use key from Configuration',
        overrideKeyEmpty: 'Paste key here or add multiple keys in Configuration',
        overrideModelLabel: 'Model ID Override (optional)',
        overrideModelPlaceholder: 'Use provider default model',
        passcodeLabel: 'Workspace Passcode (required for shared platform keys)',
        analyzing: 'Analyzing specification...',
        runDet: 'Run deterministic analysis',
        runAi: 'Analyze API and suggest tools',
      },
      analysis: {
        analyzerLabel: 'Analyzer:',
        fallbackActivated: 'Fallback activated',
        total: 'Total',
        putPatch: 'PUT / PATCH',
        destructive: 'Destructive',
        tags: 'Tags:',
        missingDesc: 'Missing descriptions:',
        incompleteSchemas: 'Incomplete schemas:',
        requiresReview: 'Requires review:',
        searchPlaceholder: 'Search path, summary, tag, or operationId...',
        all: 'ALL',
        noMatch: 'No endpoints match your filter.',
        selectPrompt: 'Select an endpoint to inspect details.',
        authLabel: 'Auth:',
        authRequired: 'Required',
        authNone: 'None',
        paginationLabel: 'Pagination:',
        riskLabel: 'Risk:',
        parameters: 'Parameters',
        noParams: 'No path/query/header parameters.',
      },
      tools: {
        all: 'All',
        enabledTab: 'Enabled',
        readOnly: 'Read Only',
        write: 'Write',
        destructive: 'Destructive',
        searchPlaceholder: 'Search tool name, path, or description...',
        enableAllRead: 'Enable read-only',
        enableAll: 'Enable all',
        disableAllWrites: 'Disable writes',
        disableAll: 'Disable all',
        resetSafe: 'Safe defaults',
        enabled: 'Enabled',
        disabled: 'Disabled',
        source: 'source:',
        toolName: 'MCP Tool Name (snake_case)',
        permission: 'Permission Classification',
        description: 'Tool Description (visible to connecting AI client)',
        optReadOnly: 'Read Only',
        optWrite: 'Write',
        optDestructive: 'Destructive / High Risk',
        optReview: 'Requires Review',
        destructiveWarn:
          'Destructive operation enabled. Ensure the connecting AI client asks for human confirmation before invoking.',
        writeWarn: 'Write operation enabled. Automatic retries are disabled for this endpoint.',
        accept: 'Accept',
        disable: 'Disable',
        revert: 'Revert to original endpoint tool',
        showSchema: 'JSON schema',
        hideSchema: 'Hide schema',
        noMatch: 'No tools match your search or filter.',
      },
      generate: {
        intro:
          'Generate a complete, standalone Python FastMCP project including unit tests, setup_wizard.py, Dockerfile, and dynamic README.md.',
        generating: 'Generating...',
        regenerate: 'Regenerate files',
        generate: 'Generate MCP Server',
        filesTitle: 'Generated files',
        emptyHint: 'Click Generate MCP Server to inspect the generated Python source code and documentation.',
      },
      validation: {
        passed: 'Passed checks',
        warnings: 'Warnings',
        errors: 'Errors',
        playgroundTitle: 'Tool Schema Playground (dry-run)',
        playgroundDesc:
          'Validate tool arguments and preview the pinned HTTP request without calling your live API or executing destructive actions.',
        noEnabledTools: 'No tools are enabled. Return to Step 6 to enable at least one tool.',
        selectTool: 'Select tool',
        validateBtn: 'Validate arguments',
        outputLabel: 'Validation output',
        outputPlaceholder: 'Click "Validate arguments" to preview the pinned HTTP call.',
        copyCurl: 'Copy cURL',
        curlCopied: 'cURL command copied.',
        curlLabel: 'Equivalent cURL command (placeholder credentials)',
      },
      export: {
        enabledTools: 'enabled tools',
        authLabel: 'Auth:',
        zeroCreds: 'Zero credentials bundled',
        packaging: 'Packaging ZIP...',
        exportZip: 'Export MCP Server (.zip)',
        connectTitle: 'Connect to your AI client',
        connectNote:
          'Note: MCPForge uses Gemini/Groq/OpenRouter only during analysis. Your exported server runs independently and needs no LLM API key.',
        copyJson: 'Copy JSON',
        nextSteps: 'Next steps after extraction',
        copyCommands: 'Copy commands',
        exportSuccess: 'ZIP package downloaded successfully.',
      },
    },
    common: {
      lightMode: 'Light',
      darkMode: 'Dark',
      language: 'العربية',
      cancel: 'Cancel',
      reset: 'Reset',
      copy: 'Copy',
      copied: 'Copied',
      readOnly: 'Read Only',
      write: 'Write',
      destructive: 'Destructive',
      requiresReview: 'Requires Review',
      close: 'Close',
      openMenu: 'Open menu',
    },
  },
  ar: {
    brand: 'MCPForge',
    creator: {
      name: 'Abdelrahman Alaa eldeen',
      email: 'abdelrahman.ae.de@gmail.com',
      builtBy: 'تطوير وملكية',
      ownedBy: 'هذا الموقع خاص ومطوَّر بواسطة Abdelrahman Alaa eldeen',
      contact: 'تواصل',
      rights: 'جميع الحقوق محفوظة.',
    },
    nav: {
      howItWorks: 'كيف يعمل',
      security: 'الأمان',
      docs: 'التوثيق',
      dashboard: 'لوحة التحكم',
      openWorkspace: 'فتح مساحة العمل',
    },
    landing: {
      eyebrow: 'OpenAPI 3.x · Swagger 2.0 · خادم Python FastMCP مستقل',
      heroTitle: 'واجهة REST API الخاصة بك. جاهزة الآن لـ MCP.',
      heroSubtitle:
        'حوّل واجهات برمجة التطبيقات الحالية إلى خوادم MCP مستقلة وآمنة بلغة Python خلال دقائق بدون كتابة أدوات MCP يدوياً.',
      ctaPrimary: 'إنشاء مشروع جديد',
      ctaSecondary: 'تصفح التوثيق',
      featureStripStdio: 'دعم STDIO و Streamable HTTP',
      featureStripNoSecrets: 'بدون أي أسرار داخل ملف ZIP',
      previewRuntime: 'Python 3.11+ · uv',
      previewReadOnly: 'GET · قراءة فقط',
      previewWriteDisabled: 'POST · معطّلة افتراضياً',
      previewDeleteDisabled: 'DELETE · معطّلة افتراضياً',
      previewNote: 'يعمل الخادم محلياً على جهازك بالكامل بدون أي اعتماد على بقاء MCPForge متصلاً.',
      metrics: {
        steps: 'خطوات تحويل موجّهة وسهلة',
        providers: 'مزوّدي AI بالإضافة للوضع الحتمي',
        auth: 'أنواع مصادقة جاهزة وقت التشغيل',
        clients: 'إعدادات جاهزة لعملاء MCP',
      },
      howTitle: 'من مواصفة OpenAPI إلى خادم مستقل',
      howSubtitle:
        'تحليل حتمي وتوليد كود موثوق مع تصميم ذكي لأسماء الأدوات ووصفها. يعمل الخادم المُصدَّر محلياً بالكامل دون الاعتماد على MCPForge.',
      howSteps: [
        {
          num: '01',
          title: 'استيراد المواصفة',
          desc: 'ارفع ملف OpenAPI بصيغة JSON أو YAML، أو استورد رابط Swagger عام، أو أدخل نقاط النهاية يدوياً.',
        },
        {
          num: '02',
          title: 'التحليل والتصميم',
          desc: 'استخراج دقيق للبيانات، ثم اقتراح أسماء وأوصاف واضحة للأدوات عبر Gemini أو Groq أو OpenRouter.',
        },
        {
          num: '03',
          title: 'مراجعة الصلاحيات',
          desc: 'اعتمد أدوات القراءة أولاً. تظل عمليات التعديل والحذف معطّلة افتراضياً حتى توافق عليها بنفسك.',
        },
        {
          num: '04',
          title: 'التصدير والتشغيل المحلي',
          desc: 'نزّل حزمة Python FastMCP مستقلة مع اختبارات ومعالج إعداد وDockerfile وإعدادات العملاء.',
        },
      ],
      featuresTitle: 'مصمم لأنظمة الأعمال الحقيقية',
      feat1Title: 'توليد كود حتمي منفصل تماماً عن مخرجات الذكاء الاصطناعي',
      feat1Desc:
        'لا يقوم الموديل بكتابة كود Python تنفيذي عشوائي. يتم تحليل مواصفة OpenAPI بدقة، ويقترح الذكاء الاصطناعي أسماء الأدوات ووصفها بصيغة JSON مُتحقَّق منها، ثم يولّد المحرك ملفات FastMCP وHTTPX وPydantic النظيفة.',
      feat2Title: 'طبقة ذكاء اصطناعي متعددة المزوّدين',
      feat2Desc:
        'اختر Google Gemini أو Groq أو OpenRouter أو الوضع الحتمي بدون AI. أضف مفاتيحك الشخصية مؤقتاً في ذاكرة الجلسة بدون تخزين.',
      feat3Title: 'صلاحيات آمنة افتراضياً',
      feat3Desc:
        'يتم تصنيف عمليات POST وPUT وPATCH وDELETE وعمليات GET ذات الأثر الجانبي بحذر وتعطيلها حتى تعتمدها يدوياً.',
      securityTitle: 'الأمان مدمج في كل أداة مُولَّدة',
      securityPoints: [
        'تثبيت النطاق (Host Pinning) لمنع استدعاء روابط خارجية عشوائية',
        'حظر العناوين المحلية والخاصة عند استيراد المواصفات عبر رابط',
        'فحص تلقائي للأسرار يمنع تنزيل أي ملف ZIP يحتوي على مفاتيح',
        'تعطيل إعادة المحاولة التلقائية لعمليات الكتابة والتعديل',
        'لا يتم إرسال مفاتيح الـ API الخاصة بك أبداً إلى Gemini أو Groq أو OpenRouter',
        'معالج الإعداد المحلي ينشئ ملف .env بصلاحيات مقيدة 0600',
      ],
      clientsTitle: 'اربط الخادم بتطبيق الذكاء الاصطناعي الذي تستخدمه',
      clientsSubtitle:
        'يفصل MCPForge بين مزوّد الذكاء الاصطناعي المستخدم في التحليل وبين عميل MCP الذي يشغّل خادمك محلياً.',
      clientItems: [
        { name: 'Claude Desktop', format: 'mcpServers · STDIO' },
        { name: 'Cursor', format: 'mcpServers · STDIO' },
        { name: 'VS Code (MCP)', format: 'servers · STDIO' },
        { name: 'STDIO عام', format: 'uv run python -m' },
        { name: 'Streamable HTTP', format: 'مسار /mcp' },
      ],
      footerLicense: 'MCPForge · مشروع خاص ومطوّر بواسطة Abdelrahman Alaa eldeen',
    },
    dashboard: {
      title: 'مساحة العمل',
      subtitle:
        'يتم حفظ بيانات المشاريع غير الحساسة محلياً في متصفحك فقط. لا يتم تخزين كلمات المرور أو مفاتيح API نهائياً.',
      newProject: 'مشروع جديد',
      recentProjects: 'المشاريع الأخيرة',
      providers: 'مزوّدو الذكاء الاصطناعي',
      providersHint:
        'يمكن لكل مستخدم إضافة مفتاح أو أكثر من مفاتيحه الشخصية في صفحة الإعدادات والمفاتيح حتى لا تُستهلك حصة المنصة.',
      configuration: 'الإعدادات والمفاتيح',
      docs: 'التوثيق',
      noProjects: 'لا توجد مشاريع بعد',
      noProjectsHint:
        'استورد ملف OpenAPI بصيغة JSON أو YAML أو رابط Swagger عام أو عرّف نقاط النهاية يدوياً لإنشاء أول خادم MCP.',
      noMatches: 'لا توجد مشاريع مطابقة',
      noMatchesHint: 'جرّب تعديل كلمة البحث أو فلتر الحالة.',
      searchPlaceholder: 'ابحث باسم المشروع أو الخادم...',
      filterAll: 'الكل',
      statusDraft: 'مسودة',
      statusAnalyzed: 'تم التحليل',
      statusGenerated: 'تم التوليد',
      statusExported: 'تم التصدير',
      colProject: 'المشروع',
      colAuth: 'المصادقة',
      colEndpoints: 'نقاط النهاية',
      colEnabledTools: 'الأدوات المفعّلة',
      colState: 'الحالة',
      colActions: 'الإجراءات',
      deleteProject: 'حذف',
      confirmDelete: 'تأكيد؟',
      duplicateProject: 'نسخ',
      exportJson: 'نسخ احتياطي JSON',
      importJson: 'استيراد JSON',
      importSuccess: 'تم استيراد إعدادات المشروع بنجاح.',
      importError: 'ملف النسخة الاحتياطية JSON غير صالح.',
      duplicateSuccess: 'تم إنشاء نسخة من المشروع.',
      deleteSuccess: 'تم حذف المشروع.',
      openProject: 'فتح',
      exportedLabel: 'الخوادم المصدّرة',
      endpointLabel: 'نقاط النهاية',
      toolLabel: 'الأدوات',
      enabledLabel: 'مفعّلة',
      platformConfigured: 'مفتاح المنصة مفعّل',
      byokOrDeterministic: 'محمي بالسيرفر / مفتاحك',
      rateLimiterExternal: 'Redis/Upstash خارجي',
      rateLimiterMemory: 'ذاكرة محلية (سيرفر واحد)',
      rateLimiterPrefix: 'نظام تحديد المعدل:',
      passcodeProtected: 'مفاتيح المنصة محمية برمز سري',
      standaloneTitle: 'ضمان التشغيل المستقل',
      standaloneDescPrefix: 'تعمل خوادم Python MCP المصدّرة محلياً عبر',
      standaloneDescSuffix:
        'وتتصل مباشرة بواجهة REST API الخاصة بك دون الحاجة إلى MCPForge أو أي مفتاح ذكاء اصطناعي وقت التشغيل.',
      readGuide: 'اقرأ دليل التشغيل وربط العملاء',
    },
    config: {
      title: 'الإعدادات والمفاتيح',
      subtitle:
        'أضف مفتاحاً واحداً أو أكثر من مزوّدي الذكاء الاصطناعي (Gemini أو Groq أو OpenRouter). سيتم استخدام مفاتيحك أولاً حتى لا تُستهلك حصة المنصة.',
      clearAll: 'مسح جميع المفاتيح',
      confirmClear: 'اضغط مجدداً للمسح',
      clearedNotice: 'تم مسح جميع مفاتيح الجلسة من الذاكرة.',
      privacyTitle: 'حفظ مؤقت للجلسة فقط',
      privacyDesc:
        'تبقى المفاتيح في ذاكرة التبويب الحالية فقط ولا تُحفظ في localStorage أو قاعدة البيانات أو السجلات أو ملف ZIP المُصدَّر. تُمسح فور إغلاق الصفحة أو تحديثها.',
      defaultProviderLabel: 'مزوّد التحليل المفضّل',
      autoOption: 'تلقائي (يبدّل بين مفاتيحك المضافة)',
      deterministicOption: 'حتمي فقط (بدون استدعاء AI)',
      noneAddedHint: 'أضف مفتاحاً واحداً أو أكثر بالأسفل أو استخدم الوضع الحتمي.',
      keysReadyHint: 'مفتاح/مفاتيح شخصية جاهزة في هذه الجلسة.',
      ownKeysOnlyLabel: 'استخدام مفاتيحي فقط',
      ownKeysOnlyDesc:
        'عدم الرجوع إلى مفاتيح المنصة المشتركة إذا كانت مفاتيحي غير مضافة أو فشل أحدها.',
      userKeyActive: 'مفتاحك مفعّل',
      platformFallback: 'مفتاح المنصة متاح',
      notConfigured: 'غير مضاف',
      getKey: 'الحصول على مفتاح',
      apiKeyLabel: 'مفتاح API',
      modelLabel: 'اسم الموديل (اختياري)',
      remove: 'حذف',
      testKey: 'اختبار المفتاح',
      testing: 'جاري الاختبار...',
      connected: 'متصل بنجاح',
      testFailed: 'فشل التحقق من المفتاح.',
      showKey: 'إظهار المفتاح',
      hideKey: 'إخفاء المفتاح',
      providerDescriptions: {
        gemini: 'مخرجات JSON منظمة عبر Google GenAI Interactions API.',
        groq: 'استجابة سريعة جداً متوافقة مع واجهة OpenAI.',
        openrouter: 'وصول لعدة موديلات ومزوّدين عبر مفتاح واحد متوافق مع OpenAI.',
      },
    },
    docs: {
      eyebrow: 'التوثيق التقني',
      title: 'تحويل REST API إلى خادم MCP مستقل',
      subtitle:
        'كل ما تحتاج معرفته حول معمارية MCPForge وفصل مزوّدي الذكاء الاصطناعي والتشغيل المحلي وربط العملاء وضوابط الأمان.',
      s1Title: '1. مزوّد الذكاء الاصطناعي مقابل عميل MCP',
      s1P1: 'يستخدم MCPForge مزوّد الذكاء الاصطناعي (Google Gemini أو Groq أو OpenRouter) فقط وقت التصميم لتحليل بيانات المواصفة المنقّحة واقتراح أسماء وأوصاف واضحة للأدوات. ويمكنك أيضاً العمل بالوضع الحتمي بدون أي مفتاح.',
      s1P2: 'الخادم المصدَّر بلغة Python مستقل تماماً. عند ربطه بـ Claude Desktop أو Cursor أو VS Code يتصل مباشرة بـ REST API الخاصة بك عبر ملف .env المحلي ولا يحتاج أي مفتاح ذكاء اصطناعي.',
      s2Title: '2. خطوات التشغيل السريع بعد فك ضغط ZIP',
      s3Title: '3. ضوابط الأمان والحماية',
      s3Items: [
        'لا تُرسل بيانات الاعتماد لنماذج AI: تصل للموديل فقط المسارات والملخصات والوسوم وأسماء المعاملات المنقّحة.',
        'حماية من استيراد روابط خطرة (SSRF): يتم حظر localhost والعناوين الخاصة وعناوين الميتاداتا السحابية وفحص كل إعادة توجيه.',
        'تثبيت النطاق داخل الكود المولَّد: يرفض عميل Python أي مسار يحتوي على بروتوكول أو محاولة تجاوز مسار (path traversal).',
        'صلاحيات آمنة افتراضياً: عمليات التعديل والحذف معطّلة افتراضياً ولا تتم إعادة المحاولة لها تلقائياً.',
        'بوابة فحص الأسرار قبل التصدير: يتم فحص كل أرشيف ZIP للتأكد من خلوه من المفاتيح والتوكنز قبل التحميل.',
        'دعم الأنظمة الداخلية الخاصة: ارفع ملف OpenAPI JSON أو YAML مباشرة بدلاً من استخدام رابط عام.',
      ],
      s4Title: '4. فروقات صيغة إعداد عملاء MCP',
      s4Body:
        'يستخدم Claude Desktop (claude_desktop_config.json) وCursor (.cursor/mcp.json) المفتاح الرئيسي "mcpServers"، بينما يستخدم VS Code MCP (.vscode/mcp.json) المفتاح "servers" مع "type": "stdio". الخطوة 9 تولّد لك الأكواد الجاهزة للنسخ مباشرة.',
      copyCommands: 'نسخ الأوامر',
    },
    wizard: {
      steps: [
        'استيراد API',
        'الإعدادات',
        'المصادقة',
        'مزوّد AI',
        'تحليل API',
        'تصميم الأدوات',
        'التوليد',
        'التحقق',
        'التصدير',
      ],
      stepCounter: 'الخطوة',
      back: 'رجوع',
      next: 'متابعة',
      saveDraft: 'حفظ المشروع',
      saved: 'تم الحفظ',
      quickGenerate: 'توليد سريع مباشرة',
      quickGenerateHint: 'مسار سريع: ولّد أدوات القراءة الآمنة مباشرة بدون انتظار',
      step1Title: 'استيراد مواصفة REST API',
      step2Title: 'إعدادات الخادم والواجهة',
      step3Title: 'إعداد المصادقة وقت التشغيل',
      step4Title: 'اختيار مزوّد الذكاء الاصطناعي للتحليل',
      step5Title: 'لوحة التحليل ومستكشف نقاط النهاية',
      step6Title: 'مراجعة واعتماد أدوات MCP',
      step7Title: 'توليد خادم Python MCP مستقل',
      step8Title: 'فحص التحقق ومختبر الأدوات',
      step9Title: 'تصدير الحزمة وإعداد العميل',
      exportButton: 'تصدير خادم MCP (.zip)',
      generateButton: 'توليد خادم MCP',
      analyzeButton: 'تحليل بالذكاء الاصطناعي',
      import: {
        sampleTitle: 'ابدأ بسرعة باستخدام مثال جاهز',
        tabUpload: 'رفع ملف',
        tabPaste: 'لصق JSON / YAML',
        tabUrl: 'استيراد رابط',
        tabManual: 'إدخال يدوي',
        uploadTitle: 'اسحب وأفلت أو اختر ملف OpenAPI 3.x / Swagger 2.0 (.json, .yaml, .yml)',
        uploadDropActive: 'أفلت الملف الآن لتحليل المواصفة',
        uploadHint: 'الحد الأقصى 5 ميجابايت. للواجهات الداخلية الخاصة ارفع الملف مباشرة من هنا.',
        fileTooLarge: 'حجم الملف يتجاوز الحد المسموح (5 ميجابايت).',
        parseButton: 'تحليل المواصفة',
        parsing: 'جاري التحليل...',
        urlLabel: 'رابط OpenAPI / Swagger عام بصيغة JSON أو YAML',
        fetchButton: 'جلب وتحليل',
        fetching: 'جاري الاستيراد...',
        urlSecurityNote:
          'تنبيه أمني: يتم حظر localhost والعناوين الخاصة وعناوين الميتاداتا. للأنظمة الداخلية استخدم رفع الملف.',
        urlRequired: 'أدخل رابط HTTP أو HTTPS صحيحاً للمواصفة.',
        manualTitleLabel: 'اسم الـ API',
        manualBaseUrlLabel: 'الرابط الأساسي (Base URL)',
        endpointSummaryPlaceholder: 'وصف مختصر لنقطة النهاية',
        addEndpoint: 'إضافة نقطة نهاية',
        removeEndpoint: 'حذف نقطة النهاية',
        buildManual: 'استخدام هذه النقاط',
        building: 'جاري الإنشاء...',
        loadedPrefix: 'تم التحميل:',
        endpointsCount: 'نقطة نهاية',
        sourceLabel: 'المصدر:',
        baseUrlPending: 'سيُضبط الرابط الأساسي في الخطوة 2',
      },
      settings: {
        projectName: 'اسم المشروع',
        apiName: 'اسم الـ API',
        apiDescription: 'وصف الـ API',
        baseUrl: 'الرابط الأساسي للـ API (يُثبَّت وقت التشغيل داخل خادم Python)',
        serverName: 'اسم الخادم المولَّد',
        packageName: 'اسم حزمة Python',
        apiVersion: 'إصدار الـ API',
        timeout: 'مهلة الاتصال HTTP (بالثواني)',
        transport: 'وضع الاتصال (Transport)',
        transportStdio: 'STDIO (موصى به للعملاء المحليين)',
        transportBoth: 'STDIO + Streamable HTTP اختياري',
        transportHttp: 'Streamable HTTP فقط',
        tenantId: 'معرّف المستأجر Tenant ID (اختياري، غير سري)',
        notes: 'ملاحظات أو قيود على الـ API (اختياري)',
        notesPlaceholder: 'ملاحظات داخلية، حدود المعدل، أو قيود تشغيلية...',
      },
      auth: {
        notice:
          'لا تكتب كلمات مرور أو مفاتيح حقيقية هنا أبداً. ينشئ MCPForge قيماً فارغة داخل .env.example مع معالج setup_wizard.py لإدخال أسرارك بأمان على جهازك فقط.',
        headerName: 'اسم الهيدر (Header)',
        queryName: 'اسم معامل الاستعلام (Query Param)',
        oauthTokenUrl: 'رابط توكن OAuth2 (غير سري)',
        oauthScopes: 'الصلاحيات Scopes (مفصولة بمسافة، اختياري)',
        envPrefix: 'متغير البيئة:',
        options: {
          none: { title: 'بدون مصادقة', desc: 'واجهات عامة للقراءة فقط بدون بيانات اعتماد.' },
          bearer: { title: 'Bearer Token / JWT', desc: 'يرسل Authorization: Bearer <API_TOKEN>.' },
          api_key_header: { title: 'API Key في الهيدر', desc: 'يرسل هيدر مخصصاً مثل X-API-Key.' },
          api_key_query: { title: 'API Key في الرابط', desc: 'يضيف المفتاح كمعامل استعلام في الطلب.' },
          basic: { title: 'مصادقة Basic', desc: 'يشفّر اسم المستخدم وكلمة المرور عبر Authorization: Basic.' },
          oauth2_client_credentials: {
            title: 'OAuth2 Client Credentials',
            desc: 'يجلب ويخزّن مؤقتاً توكن الوصول من رابط المصادقة.',
          },
        },
      },
      provider: {
        notice:
          'يتلقى الذكاء الاصطناعي بيانات وصفية منقّحة فقط (المسارات، الملخصات، الوسوم، أسماء المعاملات). لا تُرسل بيانات اعتماد الـ API أبداً لأي مزوّد، وتبقى مفاتيحك الشخصية في الذاكرة المؤقتة فقط.',
        activeKeysPrefix: 'المفاتيح الشخصية المفعّلة:',
        noKeysYet: 'لم تُضف مفاتيح شخصية في صفحة الإعدادات بعد.',
        ownKeysOn: 'وضع استخدام مفاتيحي فقط مفعّل.',
        platformFallbackOn: 'السماح بالرجوع لمفاتيح المنصة عند توفرها.',
        openConfig: 'فتح صفحة المفاتيح',
        statusYourKey: 'مفتاحك مفعّل',
        statusPlatform: 'محمي / مفتاحك',
        statusAddConfig: 'أضف من الإعدادات',
        statusByokReq: 'يتطلب مفتاحك',
        statusReadyKeys: 'مفتاح جاهز',
        statusPlatformReady: 'المنصة جاهزة',
        statusDetFallback: 'وضع حتمي تلقائي',
        statusAlways: 'متاح دائماً',
        autoTitleOwn: 'تلقائي (مفاتيحك الشخصية)',
        autoTitleAll: 'تلقائي / افتراضي المنصة',
        autoDescOwn:
          'يبدّل بين مفاتيحك المضافة في صفحة الإعدادات تلقائياً عند حدوث خطأ مؤقت، أو يعود للوضع الحتمي بأمان.',
        autoDescAll:
          'يستخدم مفاتيحك المضافة أولاً ثم مزوّدي المنصة المتاحين، أو يعود للوضع الحتمي بأمان.',
        geminiDesc: 'يستخدم مخرجات JSON المنظمة عبر @google/genai لتسمية الأدوات وتحليلها بدقة.',
        groqDesc: 'استدلال فائق السرعة متوافق مع OpenAI باستخدام GROQ_MODEL.',
        openrouterDesc: 'بوابة متوافقة مع OpenAI تدعم اختيار معرفات OPENROUTER_MODEL بحرية.',
        detTitle: 'الوضع الحتمي فقط (بدون AI)',
        detDesc:
          'يولّد أدوات MCP مباشرة من معرفات وملخصات OpenAPI دون الاتصال بأي نموذج ذكاء اصطناعي خارجي.',
        overrideKeyLabel: 'مفتاح مؤقت لمرة واحدة (اختياري — لا يُحفظ أبداً)',
        overrideKeyHasConfig: 'اتركه فارغاً لاستخدام المفتاح المضاف في صفحة الإعدادات',
        overrideKeyEmpty: 'الصق مفتاحاً هنا أو أضف عدة مفاتيح من صفحة الإعدادات',
        overrideModelLabel: 'تخصيص اسم الموديل (اختياري)',
        overrideModelPlaceholder: 'استخدام الموديل الافتراضي للمزوّد',
        passcodeLabel: 'رمز مساحة العمل (مطلوب لمفاتيح المنصة المشتركة)',
        analyzing: 'جاري تحليل المواصفة...',
        runDet: 'تشغيل التحليل الحتمي',
        runAi: 'تحليل الـ API واقتراح الأدوات',
      },
      analysis: {
        analyzerLabel: 'المحلّل المستخدم:',
        fallbackActivated: 'تم تفعيل البديل التلقائي',
        total: 'الإجمالي',
        putPatch: 'PUT / PATCH',
        destructive: 'حذف / حساس',
        tags: 'الوسوم:',
        missingDesc: 'بدون وصف:',
        incompleteSchemas: 'مخططات ناقصة:',
        requiresReview: 'تحتاج مراجعة:',
        searchPlaceholder: 'ابحث بالمسار أو الوصف أو الوسم أو operationId...',
        all: 'الكل',
        noMatch: 'لا توجد نقاط نهاية تطابق البحث.',
        selectPrompt: 'اختر نقطة نهاية لعرض تفاصيلها.',
        authLabel: 'المصادقة:',
        authRequired: 'مطلوبة',
        authNone: 'بدون',
        paginationLabel: 'الترقيم:',
        riskLabel: 'الخطورة:',
        parameters: 'المعاملات',
        noParams: 'لا توجد معاملات مسار أو استعلام أو هيدر.',
      },
      tools: {
        all: 'الكل',
        enabledTab: 'المفعّلة',
        readOnly: 'قراءة فقط',
        write: 'كتابة',
        destructive: 'حساس / حذف',
        searchPlaceholder: 'ابحث باسم الأداة أو المسار أو الوصف...',
        enableAllRead: 'تفعيل القراءة فقط',
        enableAll: 'تفعيل الكل',
        disableAllWrites: 'تعطيل الكتابة',
        disableAll: 'تعطيل الكل',
        resetSafe: 'إعدادات آمنة',
        enabled: 'مفعّلة',
        disabled: 'معطّلة',
        source: 'المصدر:',
        toolName: 'اسم أداة MCP (snake_case)',
        permission: 'تصنيف الصلاحية',
        description: 'وصف الأداة (يظهر لعميل الذكاء الاصطناعي)',
        optReadOnly: 'قراءة فقط',
        optWrite: 'كتابة / تعديل',
        optDestructive: 'حذف / عالي الخطورة',
        optReview: 'يحتاج مراجعة',
        destructiveWarn:
          'تم تفعيل عملية حساسة أو حذف. تأكد من أن عميل الذكاء الاصطناعي يطلب موافقة بشرية قبل التنفيذ.',
        writeWarn: 'تم تفعيل عملية كتابة. إعادة المحاولة التلقائية معطّلة لهذه النقطة.',
        accept: 'تفعيل',
        disable: 'تعطيل',
        revert: 'استعادة الأداة الأصلية',
        showSchema: 'مخطط JSON',
        hideSchema: 'إخفاء المخطط',
        noMatch: 'لا توجد أدوات مطابقة للبحث أو الفلتر.',
      },
      generate: {
        intro:
          'ولّد مشروع Python FastMCP متكاملاً ومستقلاً يشمل اختبارات الوحدة وsetup_wizard.py وDockerfile وملف README.md مخصصاً.',
        generating: 'جاري التوليد...',
        regenerate: 'إعادة التوليد',
        generate: 'توليد خادم MCP',
        filesTitle: 'الملفات المولّدة',
        emptyHint: 'اضغط على توليد خادم MCP لمعاينة كود Python والتوثيق الناتج.',
      },
      validation: {
        passed: 'فحوصات ناجحة',
        warnings: 'تحذيرات',
        errors: 'أخطاء',
        playgroundTitle: 'مختبر مخطط الأدوات (محاكاة آمنة)',
        playgroundDesc:
          'تحقّق من صحة معاملات الأداة وعاين طلب HTTP المثبّت بدون إرسال أي طلب فعلي إلى الـ API الحقيقي.',
        noEnabledTools: 'لا توجد أدوات مفعّلة. ارجع للخطوة 6 لتفعيل أداة واحدة على الأقل.',
        selectTool: 'اختر الأداة',
        validateBtn: 'التحقق من المعاملات',
        outputLabel: 'نتيجة التحقق',
        outputPlaceholder: 'اضغط "التحقق من المعاملات" لمعاينة طلب HTTP المثبّت.',
        copyCurl: 'نسخ أمر cURL',
        curlCopied: 'تم نسخ أمر cURL.',
        curlLabel: 'أمر cURL المكافئ (بقيم مصادقة توضيحية)',
      },
      export: {
        enabledTools: 'أداة مفعّلة',
        authLabel: 'المصادقة:',
        zeroCreds: 'بدون أي أسرار مضمّنة',
        packaging: 'جاري تجهيز ملف ZIP...',
        exportZip: 'تصدير خادم MCP (.zip)',
        connectTitle: 'ربط الخادم بعميل الذكاء الاصطناعي',
        connectNote:
          'ملاحظة: يستخدم MCPForge نماذج Gemini/Groq/OpenRouter وقت التحليل فقط. الخادم المصدَّر مستقل تماماً ولا يحتاج أي مفتاح AI.',
        copyJson: 'نسخ JSON',
        nextSteps: 'الخطوات التالية بعد فك الضغط',
        copyCommands: 'نسخ الأوامر',
        exportSuccess: 'تم تحميل حزمة ZIP بنجاح.',
      },
    },
    common: {
      lightMode: 'فاتح',
      darkMode: 'داكن',
      language: 'English',
      cancel: 'إلغاء',
      reset: 'إعادة تعيين',
      copy: 'نسخ',
      copied: 'تم النسخ',
      readOnly: 'قراءة فقط',
      write: 'كتابة',
      destructive: 'حساس / حذف',
      requiresReview: 'يحتاج مراجعة',
      close: 'إغلاق',
      openMenu: 'فتح القائمة',
    },
  },
};
