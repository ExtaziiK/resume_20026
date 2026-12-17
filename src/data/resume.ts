/**
 * Single source of truth for all professional information.
 * Every fact below comes from the resume PDF (CV_Abdelkadir_Mehri.pdf);
 * the English version is a faithful translation of the French original.
 */
import type { Experience, L10n, SkillGroup } from './types';

const same = (s: string): L10n => ({ en: s, fr: s });

export const asset = (file: string) => `${import.meta.env.BASE_URL}${file}`;

export const profile = {
  name: 'Kader Mehri',
  title: same('Design Support Engineer'),
  specialties: { en: 'AI & Automation | Cloud & DevOps', fr: 'IA & Automatisation | Cloud & DevOps' } as L10n,
  location: same('Paris, France'),
  tagline: {
    en: 'Bridging intelligent automation, cloud infrastructure, and engineering.',
    fr: "Relier l'automatisation intelligente, l'infrastructure cloud et l'ingénierie.",
  } as L10n,
  summary: {
    en: 'Support and cloud engineer with more than 5 years of experience at MicroStrategy and Lumen Technologies, operating multi-cloud infrastructure (AWS, Azure, GCP), driving DevOps automation (Kubernetes, Terraform, CI/CD) and delivering expert-level technical support. Now specialized in designing and supporting AI and automation solutions (generative AI, Microsoft Power Automate, Microsoft Copilot). AWS Solutions Architect certified.',
    fr: "Ingénieur support et cloud avec plus de 5 ans d'expérience chez MicroStrategy et Lumen Technologies, dans l'exploitation d'infrastructures multi-cloud (AWS, Azure, GCP), l'automatisation DevOps (Kubernetes, Terraform, CI/CD) et le support technique de niveau expert. Aujourd'hui spécialisé dans la conception et le support de solutions d'IA et d'automatisation (IA générative, Microsoft Power Automate, Microsoft Copilot). Certifié AWS Solutions Architect.",
  } as L10n,
  email: 'mehri.abdelkadir@gmail.com',
  phone: '+33 7 44 88 84 37',
  phoneHref: 'tel:+33744888437',
  linkedin: 'https://linkedin.com/in/abdelkadir-mehri-b6572a299',
  linkedinLabel: 'linkedin.com/in/abdelkadir-mehri-b6572a299',
  resumeFile: 'CV_Abdelkadir_Mehri.pdf',
  photo: 'kader-mehri.png',
};

/** Ordered oldest → newest (the career timeline reads left to right). */
export const experiences: Experience[] = [
  {
    id: 'support',
    title: same('Support Engineer'),
    company: 'MicroStrategy',
    period: { en: 'Aug. 2021 – Sept. 2022', fr: 'Août 2021 – Sept. 2022' },
    year: '2021',
    bullets: [
      {
        text: {
          en: 'Provided multilingual support and troubleshooting for a wide variety of customers across the full range of MicroStrategy products:',
          fr: "Assurer un support multilingue et le dépannage pour une grande variété de clients sur l'ensemble des produits MicroStrategy :",
        },
        sub: [
          {
            label: { en: 'Server', fr: 'Serveur' },
            text: { en: 'services on Linux/Windows servers, performance.', fr: 'services sur serveurs Linux/Windows, performance.' },
          },
          {
            label: same('Web'),
            text: {
              en: 'web application deployment (Tomcat, IIS, JBoss), SSL/HTTPS, proxy and load balancer troubleshooting.',
              fr: "déploiement d'applications web (Tomcat, IIS, JBoss), résolution de problèmes SSL/HTTPS, proxy, répartiteur de charge.",
            },
          },
          {
            label: same('Client'),
            text: {
              en: 'troubleshooting the SQL query engine, metadata and data warehouses, report and dashboard execution.',
              fr: 'dépannage du moteur de requêtes SQL, métadonnées et entrepôts de données, exécution de rapports et tableaux de bord.',
            },
          },
        ],
      },
      {
        text: {
          en: 'Built strong relationships with MicroStrategy enterprise customers through high-quality daily exchanges on technical cases.',
          fr: 'Développer des relations solides avec les clients entreprise de MicroStrategy grâce à des échanges quotidiens de haute qualité sur les dossiers techniques.',
        },
      },
      {
        text: {
          en: 'Found creative, detailed solutions to the problems encountered by MicroStrategy customers.',
          fr: 'Trouver des solutions créatives et détaillées aux problèmes rencontrés par les clients MicroStrategy.',
        },
      },
    ],
  },
  {
    id: 'lead',
    title: same('Lead Support Engineer'),
    company: 'MicroStrategy',
    period: { en: 'Sept. 2022 – Sept. 2023', fr: 'Sept. 2022 – Sept. 2023' },
    year: '2022',
    bullets: [
      {
        text: {
          en: 'Handled escalated customer issues and collaborated with cross-functional teams to speed up solutions and ensure customer satisfaction.',
          fr: 'Gérer les problèmes clients escaladés et collaborer avec les équipes interfonctionnelles pour accélérer les solutions et garantir la satisfaction client.',
        },
      },
      {
        text: {
          en: 'Acted as a technical expert on complex issues, providing guidance and assistance to team members.',
          fr: "Agir en tant qu'expert technique sur des problématiques complexes, en fournissant des conseils et une assistance aux membres de l'équipe.",
        },
      },
      {
        text: {
          en: 'Mentored and trained new support engineers, sharing best practices for diagnosis and incident resolution.',
          fr: 'Encadrer et former les nouveaux ingénieurs support, en partageant les bonnes pratiques de diagnostic et de résolution des incidents.',
        },
      },
      {
        text: {
          en: 'Wrote and updated knowledge base articles and internal procedures to speed up the resolution of recurring tickets.',
          fr: "Rédiger et mettre à jour les articles de la base de connaissances et les procédures internes afin d'accélérer la résolution des tickets récurrents.",
        },
      },
    ],
  },
  {
    id: 'senior-cloud',
    title: same('Senior Cloud Support Engineer'),
    company: 'MicroStrategy',
    period: { en: 'Sept. 2023 – May 2026', fr: 'Sept. 2023 – Mai 2026' },
    year: '2023',
    bullets: [
      {
        text: {
          en: "Managed and maintained the company's cloud infrastructure, deployments and internal tools, ensuring high availability and reliability of production environments.",
          fr: "Gérer et maintenir l'infrastructure cloud de l'entreprise, les déploiements et les outils internes, en garantissant une haute disponibilité et une grande fiabilité des environnements de production.",
        },
      },
      {
        text: {
          en: 'Administered large-scale MicroStrategy deployments on AWS, Azure and GCP, using Kubernetes for orchestration, scaling and stability.',
          fr: "Administrer des déploiements MicroStrategy à grande échelle sur AWS, Azure et GCP, en utilisant Kubernetes pour l'orchestration, la montée en charge et la stabilité.",
        },
      },
      {
        text: {
          en: 'Built, maintained and improved CI/CD pipelines and automation processes to streamline releases, infrastructure changes and customer migrations.',
          fr: "Créer, maintenir et améliorer les pipelines CI/CD et les processus d'automatisation afin de faciliter les mises en production, les changements d'infrastructure et les migrations clients.",
        },
      },
      {
        text: {
          en: 'Led and simplified customer migrations from on-premises systems to the cloud, limiting manual work and service interruptions through automated update and deployment processes.',
          fr: 'Piloter et simplifier les migrations des clients des systèmes sur site vers le cloud, en limitant les interventions manuelles et les interruptions de service grâce à des processus automatisés de mise à jour et de déploiement.',
        },
      },
      {
        text: {
          en: 'Proactively detected infrastructure weak points and performance issues, and implemented improvements with the development and test teams.',
          fr: "Détecter de façon proactive les points faibles de l'infrastructure et les problèmes de performance, et mettre en place des améliorations avec les équipes de développement et de test.",
        },
      },
      {
        text: {
          en: 'Set up and improved monitoring, logging and alerting tools (Grafana dashboards, OpsGenie alerts) to respond quickly to incidents.',
          fr: "Mettre en place et améliorer les outils de supervision, de journalisation et d'alertes (tableaux de bord Grafana, alertes OpsGenie) pour réagir rapidement aux incidents.",
        },
      },
      {
        text: {
          en: "Worked closely with technical leads and the CTO to align the infrastructure with the company's and the technical teams' goals.",
          fr: "Travailler en étroite collaboration avec les responsables techniques et le CTO afin d'aligner l'infrastructure avec les objectifs de l'entreprise et des équipes techniques.",
        },
      },
    ],
  },
  {
    id: 'design-support',
    title: { en: 'Design Support Engineer (AI/Automation Solutions)', fr: 'Design Support Engineer (AI/Automation Solutions)' },
    company: 'Lumen Technologies',
    period: { en: 'June 2026 – Present', fr: "Juin 2026 – Aujourd'hui" },
    year: '2026',
    current: true,
    bullets: [
      {
        text: {
          en: 'Design and support the implementation of AI and automation solutions for network engineering and operations teams.',
          fr: "Concevoir et accompagner la mise en œuvre de solutions d'IA et d'automatisation pour les équipes d'ingénierie et d'exploitation réseau.",
        },
      },
      {
        text: {
          en: 'Develop automation scripts and workflows (Python, APIs) to reduce manual tasks and accelerate design processes.',
          fr: "Développer des scripts et des workflows d'automatisation (Python, API) afin de réduire les tâches manuelles et d'accélérer les processus de conception.",
        },
      },
      {
        text: {
          en: 'Analyze needs with product and engineering teams, identify AI use cases and ensure their integration into existing tools.',
          fr: "Analyser les besoins avec les équipes produit et ingénierie, identifier les cas d'usage de l'IA et assurer leur intégration dans les outils existants.",
        },
      },
      {
        text: {
          en: 'Provide technical support for deployed solutions: diagnosis, incident resolution and continuous improvement of reliability and performance.',
          fr: "Assurer le support technique des solutions déployées : diagnostic, résolution d'incidents et amélioration continue de la fiabilité et des performances.",
        },
      },
      {
        text: {
          en: 'Write technical documentation and help users adopt new tools.',
          fr: "Rédiger la documentation technique et accompagner les utilisateurs dans l'adoption des nouveaux outils.",
        },
      },
    ],
  },
];

export const skillGroups: SkillGroup[] = [
  {
    id: 'ai',
    label: { en: 'AI & Automation', fr: 'IA & Automatisation' },
    items: [
      { en: 'Generative AI', fr: 'IA générative' },
      { en: 'AI-Powered Solutions', fr: "Solutions basées sur l'IA" },
      same('Automation Testing'),
    ],
  },
  { id: 'microsoft', label: { en: 'Microsoft tools', fr: 'Outils Microsoft' }, items: [same('Microsoft Power Automate'), same('Microsoft Copilot')] },
  { id: 'cloud', label: same('Cloud'), items: [same('AWS'), same('Azure'), same('GCP')] },
  {
    id: 'devops',
    label: same('DevOps & Infrastructure'),
    items: [same('Kubernetes'), same('Terraform'), same('Ansible'), same('GitHub CI/CD')],
  },
  { id: 'db', label: { en: 'Databases', fr: 'Bases de données' }, items: [same('MySQL'), same('PostgreSQL')] },
  { id: 'os', label: { en: 'Operating systems', fr: "Systèmes d'exploitation" }, items: [same('Linux'), same('Windows Server')] },
  { id: 'web', label: { en: 'Web servers', fr: 'Serveurs web' }, items: [same('IIS'), same('Tomcat'), same('JBoss')] },
  { id: 'monitoring', label: { en: 'Monitoring', fr: 'Supervision' }, items: [same('Grafana'), same('OpsGenie')] },
  { id: 'languages', label: { en: 'Languages', fr: 'Langages' }, items: [same('Python'), same('Bash')] },
  { id: 'ticketing', label: { en: 'Ticketing', fr: 'Gestion de tickets' }, items: [same('ServiceNow'), same('Jira'), same('Rally')] },
];

export const education = {
  degrees: [
    {
      id: 'master',
      title: { en: "Master's Degree in Electronics and Telecommunications", fr: 'Master en Électronique et Télécommunications' } as L10n,
      kind: { en: 'Master’s degree', fr: 'Master' } as L10n,
    },
    {
      id: 'licence',
      title: { en: "Bachelor's Degree in Industrial Automation", fr: 'Licence en Automatisme industriel' } as L10n,
      kind: { en: 'Bachelor’s degree', fr: 'Licence' } as L10n,
    },
  ],
  certifications: [
    {
      id: 'aws',
      title: { en: 'AWS Solutions Architect Certification', fr: 'Certification AWS Solutions Architect' } as L10n,
      kind: { en: 'Certification', fr: 'Certification' } as L10n,
    },
  ],
};

export const spokenLanguages: { name: L10n; level: L10n }[] = [
  { name: { en: 'French', fr: 'Français' }, level: { en: 'Fluent', fr: 'Courant' } },
  { name: { en: 'English', fr: 'Anglais' }, level: { en: 'Professional', fr: 'Professionnel' } },
];

export const interests: L10n[] = [
  { en: 'Blockchain technology (node operator)', fr: 'Technologie blockchain (opérateur de nœuds)' },
];

export const currentRole = experiences[experiences.length - 1];
export const seniorCloudRole = experiences[2];
export const leadRole = experiences[1];
export const supportRole = experiences[0];
