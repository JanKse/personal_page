interface Service {
    id?: string;
    title: string;
    summary: string;
    deliverables: string[];
    audience: string;
    icon: string;
    link?: { href: string; text: string };
}

interface ServiceCategory {
    href: string;
    title: string;
    teaser: string;
    cta: string;
    services: Service[];
}

const software: ServiceCategory = {
    href: '/services/software/',
    title: 'Software & AI',
    teaser: 'Python backends and integrations, AI agents and MCP tools, test automation and CI/CD. For software and product teams.',
    cta: 'See software & AI services',
    services: [
        {
            title: 'Backend & API Development',
            summary: 'A Python service that collects, stores and serves your data, or connects systems that do not talk to each other yet.',
            deliverables: [
                'REST API in FastAPI with validation and OpenAPI documentation',
                'Data model in PostgreSQL or MongoDB',
                'Integration with your existing systems and third-party APIs',
                'Docker setup, tests and hand-over documentation',
            ],
            audience: 'Product teams and companies that need an internal tool, an integration or extra backend capacity.',
            icon: '<ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path>',
            link: { href: '/projects/iot-platform/', text: 'Example: FastAPI platform for IoT data' },
        },
        {
            title: 'AI Agents & MCP Tools',
            summary: 'A small, fixed-scope pilot that connects a language model to your own systems, so it can gather evidence and prepare a result that a person approves.',
            deliverables: [
                'MCP server that exposes your systems as well-defined tools, read-only by default',
                'Agent with structured, validated output instead of free text',
                'Human approval, usage limits and tracing',
                'Evaluation set, so you can measure whether a change made it better or worse',
            ],
            audience: 'Teams with a repetitive analysis or triage task who want measured results before investing more in AI.',
            icon: '<rect x="4" y="4" width="16" height="16" rx="2" ry="2"></rect><rect x="9" y="9" width="6" height="6"></rect><line x1="9" y1="1" x2="9" y2="4"></line><line x1="15" y1="1" x2="15" y2="4"></line><line x1="9" y1="20" x2="9" y2="23"></line><line x1="15" y1="20" x2="15" y2="23"></line><line x1="20" y1="9" x2="23" y2="9"></line><line x1="20" y1="14" x2="23" y2="14"></line><line x1="1" y1="9" x2="4" y2="9"></line><line x1="1" y1="14" x2="4" y2="14"></line>',
            link: { href: '/thoughts/triage-agent-mcp-gateway/', text: 'Read: building a triage agent and an MCP gateway' },
        },
        {
            title: 'Test Automation & CI/CD',
            summary: 'Replace manual testing and hand-made releases with automated tests and a pipeline that runs on every change.',
            deliverables: [
                'Automated test framework in Python',
                'CI/CD pipeline in GitHub Actions or Azure DevOps with test gates',
                'Test reports and trends your team can act on',
                'Versioned releases and hand-over documentation',
            ],
            audience: 'Software teams that still test or release by hand, or whose test suite nobody trusts.',
            icon: '<polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline>',
        },
    ],
};

const plc: ServiceCategory = {
    href: '/services/plc-automation/',
    title: 'PLC & Industrial Automation',
    teaser: 'PLC and HMI programming, protocol troubleshooting, code audits, and testing, CI/CD and simulation for PLC projects. For integrators, machine builders and plants.',
    cta: 'See PLC & automation services',
    services: [
        {
            title: 'Industrial Protocol Troubleshooting',
            summary: 'Send a packet capture (PCAP) and logs from a Modbus, OPC UA, MQTT, PROFINET, or IEC 61850 issue and get a written diagnosis within 48 hours.',
            deliverables: [
                'Root-cause analysis',
                'Annotated findings',
                'Concrete fix recommendations',
            ],
            audience: 'Integrators, OEM service teams, and solar/heat-pump installers stuck on a comms problem.',
            icon: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>',
        },
        {
            title: 'Legacy PLC Code Documentation & Audit',
            summary: 'Turn undocumented PLC code (IEC 61131: ST/LD/FBD) into clear, maintainable documentation.',
            deliverables: [
                'Readable function descriptions',
                'An I/O map',
                'A risk list',
                'Modernization recommendations',
            ],
            audience: 'Plant maintenance teams and factories that inherited undocumented control code.',
            icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline>',
        },
        {
            title: 'PLC & HMI Programming',
            summary: 'New PLC programs and operator screens built to your specification, structured and documented so your team can maintain them.',
            deliverables: [
                'PLC application in IEC 61131-3 (ST/LD/FBD) for CODESYS, Siemens, B&R or ABB AC500',
                'HMI / visualization screens with alarms and recipes',
                'Fieldbus and protocol integration (PROFINET, Modbus, OPC UA, MQTT)',
                'I/O list, code documentation and a commissioning checklist',
            ],
            audience: 'Machine builders and integrators who need extra PLC/HMI capacity for a new machine or a retrofit.',
            icon: '<rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line>',
        },
        {
            id: 'test-automation',
            title: 'Test Automation & CI/CD for PLC and Embedded Projects',
            summary: 'Put your PLC or embedded code into a real pipeline: automated builds, tests without hardware where possible, and reproducible releases.',
            deliverables: [
                'CI pipeline (GitHub Actions) with compile and test gates',
                'Hardware-free behavioral tests on virtual controllers or simulation',
                'Release automation with versioned, traceable artifacts',
                'Hand-over documentation your team can maintain',
            ],
            audience: 'Device makers and product teams still building and releasing PLC/embedded code by hand.',
            icon: '<polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline>',
            link: { href: '/thoughts/codesys4-cicd-github-actions/', text: 'Example: CI/CD for CODESYS 4' },
        },
        {
            title: 'Verification & Validation Support',
            summary: 'Extra V&V capacity from an engineer who has done it on real industrial products: test planning, test design, execution and reporting.',
            deliverables: [
                'Test plans and test cases traced to requirements',
                'Hardware test setup and test automation',
                'Execution, defect reports and test summary reports',
            ],
            audience: 'Engineering teams facing a release, a certification step, or a test backlog without enough V&V people.',
            icon: '<path d="M9 11l3 3L22 4"></path><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>',
        },
        {
            title: 'Digital Twins & Simulation',
            summary: 'Test your control logic against a simulated plant before it touches real equipment: from a simple process model to a co-simulation coupled with a real PLC.',
            deliverables: [
                'Simulation model of the process, machine or energy network (e.g. pandapower, pandapipes, PowerFactory)',
                'Co-simulation coupling with the real or virtual PLC over OPC UA or Modbus (Mosaik)',
                'Automated test scenarios, including faults that are unsafe to test on site',
                'Result reports and a setup your team can re-run',
            ],
            audience: 'Teams validating control or protection logic for machines, energy grids or heating networks before commissioning.',
            icon: '<polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline>',
            link: { href: '/projects/co-simulation/', text: 'Example: PowerFactory and PLC co-simulation' },
        },
    ],
};

// Software comes first everywhere the two categories are listed.
const serviceCategories = [software, plc];

export { software, plc, serviceCategories };
export type { ServiceCategory };
