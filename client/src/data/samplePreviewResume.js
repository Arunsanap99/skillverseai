/**
 * Sample resume dataset used for real-time document preview rendering
 * inside ResumeTemplateCard and template preview displays.
 */
export const SAMPLE_AVATAR = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80';

export const SAMPLE_PREVIEW_RESUME = {
  personal: {
    fullName: 'Alex Morgan',
    headline: 'Senior Full-Stack Software Engineer',
    email: 'alex.morgan@example.com',
    phone: '+1 (415) 555-0192',
    location: 'San Francisco, CA',
    linkedin: 'linkedin.com/in/alex-morgan',
    github: 'github.com/alex-morgan',
    portfolio: 'alexmorgan.dev',
    photo: SAMPLE_AVATAR,
  },
  summary:
    'Results-oriented engineer with 6+ years building high-throughput distributed web applications and microservices. Passionate about developer experience, system reliability, and shipping products that scale to millions of users.',
  experience: [
    {
      id: 'exp-1',
      position: 'Lead Engineer',
      company: 'CloudScale Inc.',
      location: 'San Francisco, CA',
      employmentType: 'Full-time',
      startDate: 'Jan 2022',
      endDate: '',
      currentlyWorking: true,
      responsibilities: [
        'Architected event-ingestion pipeline handling 50k req/s using Node.js and Kafka.',
        'Decreased P99 API latency by 42% through query caching and database sharding.',
        'Led a team of 6 engineers; established code-review standards and CI/CD workflows.',
      ],
      technologies: ['Node.js', 'React', 'TypeScript', 'PostgreSQL', 'Kafka', 'AWS'],
    },
    {
      id: 'exp-2',
      position: 'Software Engineer II',
      company: 'DataSync Labs',
      location: 'Remote',
      employmentType: 'Full-time',
      startDate: 'Jun 2019',
      endDate: 'Dec 2021',
      currentlyWorking: false,
      responsibilities: [
        'Built real-time analytics dashboard serving 200k daily active users.',
        'Migrated legacy monolith to 12 independent microservices, reducing deploy time by 70%.',
        'Authored internal TypeScript SDK adopted across 4 product teams.',
      ],
      technologies: ['React', 'GraphQL', 'Go', 'Redis', 'Docker', 'GCP'],
    },
  ],
  education: [
    {
      id: 'edu-1',
      degree: 'B.S.',
      fieldOfStudy: 'Computer Science',
      institution: 'University of California, Berkeley',
      startDate: 'Aug 2015',
      endDate: 'May 2019',
      score: 'GPA 3.8 / 4.0',
      description: '',
    },
  ],
  skills: [
    {
      id: 'sk-1',
      category: 'Languages',
      skills: ['TypeScript', 'JavaScript', 'Go', 'Python', 'SQL'],
    },
    {
      id: 'sk-2',
      category: 'Frameworks',
      skills: ['React', 'Next.js', 'Node.js', 'GraphQL', 'Tailwind CSS'],
    },
    {
      id: 'sk-3',
      category: 'Infrastructure',
      skills: ['AWS', 'GCP', 'Docker', 'Kubernetes', 'Terraform'],
    },
  ],
  projects: [
    {
      id: 'proj-1',
      title: 'OpenMetrics — Open-Source Observability SDK',
      role: 'Creator & Maintainer',
      startDate: 'Mar 2023',
      endDate: '',
      current: true,
      description:
        'A lightweight TypeScript library for structured logging and distributed tracing. 2.4k GitHub stars, 60k monthly npm downloads.',
      technologies: ['TypeScript', 'OpenTelemetry', 'Jest'],
      link: 'github.com/alex-morgan/openmetrics',
    },
  ],
  certifications: [
    {
      id: 'cert-1',
      name: 'AWS Certified Solutions Architect – Professional',
      issuer: 'Amazon Web Services',
      date: 'Sep 2023',
      credentialId: 'AWS-SAP-00123',
    },
  ],
  achievements: [],
  languages: [],
  courses: [],
  extracurricular: [],
  publications: [],
  customSections: [],
  sectionOrder: ['summary', 'experience', 'education', 'skills', 'projects', 'certifications'],
  sectionVisibility: {
    summary: true,
    experience: true,
    education: true,
    skills: true,
    projects: true,
    certifications: true,
    achievements: false,
    languages: false,
    courses: false,
    extracurricular: false,
    publications: false,
  },
};
