/**
 * portfolio.js -Canonical portfolio content for MaVionix.
 * Structured for scalable additions: add projects to PORTFOLIO_PROJECTS array.
 */

export const PORTFOLIO_SEO = {
  title: 'MaVionix India Private Limited Portfolio — AI Solutions & Website Development',
  description:
    'Explore MaVionix India Private Limited portfolio of AI Solutions and Website Development — including custom websites, e-commerce platforms, landing pages, web UI/UX interfaces, AI chatbots, and workflow automation case studies.',
  canonical: 'https://www.mavionix.in/portfolio',
  ogImage:
    'https://images.unsplash.com/photo-1553877522-43269d4ea984?w=1200&h=630&fit=crop',
};

/** Grouped filter categories mapped exclusively to our two core services */
export const WEBSITE_PROJECT_CATEGORIES = [
  'corporate',
  'ecommerce',
  'landing-page',
  'portfolio-site',
  'service-site',
  'branding',
  'uiux',
  'mobile',
  'seo',
  'cybersecurity',
];

export const AI_SOLUTION_PROJECT_CATEGORIES = [
  'chatbot',
  'marketing',
  'data-analytics',
];

export const PORTFOLIO_FILTERS = [
  { id: 'all', label: 'All Projects' },
  { id: 'website-development', label: 'Website Development' },
  { id: 'ai-solutions', label: 'AI Solutions' },
];

export const SERVICE_CATEGORIES = [
  {
    id: 'website-development',
    number: '01',
    title: 'Website Development',
    description:
      'End-to-end development of fully responsive, cross-browser compatible websites tailored to your brand identity and business goals.',
    purpose:
      'To provide businesses with a professional digital presence that loads fast, looks great on all devices, and drives user engagement.',
    icon: 'Globe',
  },
  {
    id: 'ecommerce-development',
    number: '02',
    title: 'E-Commerce Development',
    description:
      'Building feature-rich online stores with product catalog management, secure payment gateways, shopping cart systems, and order tracking.',
    purpose:
      'To help businesses sell online with a seamless, conversion-optimized shopping experience for their customers.',
    icon: 'ShoppingCart',
  },
  {
    id: 'landing-page-design',
    number: '03',
    title: 'Landing Page Design',
    description:
      'High-conversion single-page websites designed specifically for marketing campaigns, product launches, and lead generation funnels.',
    purpose:
      'To maximize conversions and minimize bounce rates by presenting a focused, action-oriented page to targeted audiences.',
    icon: 'Rocket',
  },
  {
    id: 'corporate-websites',
    number: '04',
    title: 'Corporate Websites',
    description:
      'Professional multi-page websites designed for enterprises and established businesses, featuring service listings, team pages, and client portals.',
    purpose:
      'To build a strong digital brand presence that communicates authority, trust, and professionalism to potential clients and partners.',
    icon: 'Building2',
  },
  {
    id: 'portfolio-websites',
    number: '05',
    title: 'Portfolio Websites',
    description:
      'Custom-designed personal branding websites for developers, designers, photographers, and other professionals to showcase their work and skills.',
    purpose:
      'To help professionals establish a strong online presence that attracts career opportunities and client inquiries.',
    icon: 'Layout',
  },
  {
    id: 'ui-ux-design',
    number: '06',
    title: 'UI/UX Design for Web',
    description:
      'User-centered interface design services including wireframing, prototyping, design systems, and interactive mockups for web applications.',
    purpose:
      'To ensure every web product MaVionix India Private Limited delivers is not just functional but delightful to use, with intuitive navigation and visual hierarchy.',
    icon: 'Palette',
  },
  {
    id: 'website-maintenance',
    number: '07',
    title: 'Website Maintenance',
    description:
      'Ongoing maintenance packages including content updates, security patches, performance monitoring, and technical support for live websites.',
    purpose:
      'To keep client websites secure, up-to-date, and running at peak performance long after the initial launch.',
    icon: 'Wrench',
  },
  {
    id: 'seo-optimization',
    number: '08',
    title: 'Technical Web SEO & Performance',
    description:
      'On-page and technical Website Development optimizations including semantic HTML, meta structure, site speed improvement, and structured data implementation.',
    purpose:
      'To improve organic search discoverability, page performance, and technical health across MaVionix India Private Limited client websites.',
    icon: 'Search',
  },
  {
    id: 'ai-chatbot-development',
    number: '09',
    title: 'AI Chatbot Development',
    description:
      'Intelligent conversational AI chatbots powered by NLP and machine learning, integrated into websites, web portals, and enterprise platforms.',
    purpose:
      'To automate customer support, lead qualification, and user engagement, reducing operational costs while improving response times.',
    icon: 'Bot',
  },
  {
    id: 'graphic-design-branding',
    number: '10',
    title: 'Web Visual Systems & Design Tokens',
    description:
      'Cohesive web-ready visual systems built inside Website Development — including SVG marks, design tokens, typography scales, responsive card layouts, and interactive web decks.',
    purpose:
      'To help businesses maintain a consistent, memorable visual interface across every page and touchpoint of their web platform.',
    icon: 'Brush',
  },
  {
    id: 'mobile-app-development',
    number: '11',
    title: 'Responsive Web Apps & PWAs',
    description:
      'Mobile-first responsive web applications and Progressive Web Apps engineered to work seamlessly across phones, tablets, and desktops.',
    purpose:
      "To extend a business's Website Development presence to mobile users with fast, reliable, installable web experiences.",
    icon: 'Smartphone',
  },
  {
    id: 'digital-marketing',
    number: '12',
    title: 'AI Conversion & Lead Workflows',
    description:
      'AI-powered lead nurturing, automated email trigger pipelines, and conversion-focused landing architectures connected to your website and CRM.',
    purpose:
      'To maximize lead capture, response speed, and customer retention through intelligent AI Solutions integrated with your website.',
    icon: 'Megaphone',
  },
  {
    id: 'cybersecurity-services',
    number: '13',
    title: 'Web Application Security Hardening',
    description:
      'Website and API security checks built into Website Development — including OWASP reviews, authentication hardening, firewall rules, and deployment audits.',
    purpose:
      'To protect client websites and AI-integrated web applications from vulnerabilities, unauthorized access, and downtime.',
    icon: 'Shield',
  },
  {
    id: 'data-analytics-ai',
    number: '14',
    title: 'Data Analytics & AI Solutions',
    description:
      'Advanced data analytics, business intelligence dashboards, predictive modelling, and custom AI/ML solutions tailored to business needs.',
    purpose:
      'To help businesses make data-driven decisions, uncover actionable insights, and leverage artificial intelligence for competitive advantage.',
    icon: 'BarChart3',
  },
];

export const PORTFOLIO_PROJECTS = [
  {
    id: 'corporate-website-development',
    slug: 'corporate-website-development',
    category: 'corporate',
    categoryLabel: 'Website Development — Corporate Website',
    title: 'Corporate Website Development',
    shortDescription:
      'Modern corporate website with responsive design, service hierarchy, team showcase, and lead generation system.',
    image:
      'https://images.unsplash.com/photo-1551434678-e076c223a692?w=1000&h=625&fit=crop&q=85',
    technologies: [
      'HTML5',
      'CSS3',
      'JavaScript (Vanilla)',
      'React.js',
      'Node.js (contact backend)',
      'Figma (design)',
    ],
    problemStatement:
      'A mid-sized consulting firm lacked a professional online presence. Their outdated website had poor mobile responsiveness, no clear service hierarchy, and a high bounce rate — causing them to lose leads to competitors.',
    solutionDescription:
      'MaVionix India Private Limited designed and developed a modern, multi-page corporate website with a clear information architecture, compelling service pages, an interactive team section, and a contact system — optimized for both desktop and mobile.',
    outcomes: [
      'Website bounce rate dropped by 38%',
      'Contact form submissions increased by 210% within 3 months of launch',
      'Client reported a measurable increase in qualified leads from organic search',
    ],
    features: [
      'Fully responsive multi-page layout',
      'Service showcase with individual detail pages',
      'Interactive team section with modal profiles',
      'Integrated contact form with email notifications',
      'SEO-optimized meta structure and sitemap',
      'Performance-optimized with 95+ Lighthouse score',
    ],
    year: '2025',
  },
  {
    id: 'ecommerce-fashion-store',
    slug: 'ecommerce-fashion-store',
    category: 'ecommerce',
    categoryLabel: 'Website Development — E-Commerce',
    title: 'E-Commerce Fashion Store Website',
    shortDescription:
      'Complete fashion e-commerce platform with dynamic product catalog, filtering, Stripe payments, wishlist, and inventory management.',
    image:
      'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&h=500&fit=crop',
    technologies: [
      'React.js',
      'Node.js',
      'Express.js',
      'MongoDB',
      'Stripe API',
      'CSS Modules',
      'Figma',
    ],
    problemStatement:
      'A fashion startup needed a fully functional online store to sell their collection. They had no existing digital infrastructure and required a complete solution -from product listing to payment processing -within a tight timeline.',
    solutionDescription:
      'MaVionix India Private Limited built a complete e-commerce website with a dynamic product catalog, filtering by size and category, a cart and wishlist system, secure Stripe payment integration, and an admin dashboard for inventory management.',
    outcomes: [
      'The store launched on schedule and achieved 120 orders in the first 30 days',
      'Average session duration was 4.2 minutes',
      'The cart-to-checkout conversion rate reached 34% -well above the industry average of 20%',
    ],
    features: [
      'Dynamic product catalog with category and size filters',
      'Shopping cart and wishlist functionality',
      'Secure Stripe payment gateway integration',
      'Order confirmation and email notification system',
      'Admin dashboard for product and order management',
      'Mobile-first responsive design',
    ],
    year: '2025',
  },
  {
    id: 'startup-landing-page-design',
    slug: 'startup-landing-page-design',
    category: 'landing-page',
    categoryLabel: 'Website Development — Landing Page',
    title: 'Startup Landing Page Design',
    shortDescription:
      'High-converting single-page landing page with modern animations, pricing tables, and HubSpot CRM integration.',
    image:
      'https://images.unsplash.com/photo-1553877522-43269d4ea984?w=800&h=500&fit=crop',
    technologies: [
      'HTML5',
      'CSS3 (Tailwind)',
      'JavaScript',
      'Framer Motion (animations)',
      'HubSpot API',
    ],
    problemStatement:
      'A SaaS startup needed a high-converting landing page to support their product launch campaign. The page had to communicate complex product value in simple terms, capture leads, and integrate with their CRM within 2 weeks.',
    solutionDescription:
      'MaVionix India Private Limited designed and developed a focused, single-page website with a strong hero section, feature breakdown, social proof, a pricing table, and an email capture form -integrated with HubSpot for lead management.',
    outcomes: [
      'The landing page achieved a 28% email sign-up conversion rate during the launch campaign',
      'The page load time was under 1.2 seconds',
      'The startup successfully acquired 480 beta users within the first 2 weeks post-launch',
    ],
    features: [
      'Above-the-fold hero with animated headline',
      'Feature breakdown section with icon cards',
      'Social proof section with logos and testimonials',
      'Interactive pricing tier table',
      'Email capture form with HubSpot CRM integration',
      'A/B test-ready component structure',
    ],
    year: '2025',
  },
  {
    id: 'portfolio-website-developer-designer',
    slug: 'portfolio-website-developer-designer',
    category: 'portfolio-site',
    categoryLabel: 'Website Development — Portfolio Website',
    title: 'Portfolio Website for Developer / Designer',
    shortDescription:
      'Custom portfolio website with smooth interactions, project filter module, and Contentful CMS dashboard integration.',
    image:
      'https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=800&h=500&fit=crop',
    technologies: [
      'React.js',
      'Next.js',
      'Framer Motion',
      'Tailwind CSS',
      'Contentful CMS',
      'Vercel deployment',
    ],
    problemStatement:
      'A senior UX designer needed a personal portfolio website that would stand out from typical template-based portfolios. They required custom interactions, a clean project showcase, and a site that could be updated without technical knowledge.',
    solutionDescription:
      'MaVionix India Private Limited created a fully custom personal portfolio website with smooth scroll interactions, a filterable project gallery, an interactive skills section, a blog module, and a CMS-backed admin panel for content management.',
    outcomes: [
      'The client received 3 job offers and 5 freelance project inquiries within 60 days of launch',
      'The portfolio ranked on the first page of Google for their name-based search query',
      'Significantly improved their personal brand visibility',
    ],
    features: [
      'Custom animated hero with interactive type effect',
      'Filterable project gallery with modal previews',
      'Skills section with animated progress indicators',
      'Integrated blog with markdown-based CMS',
      'Dark/light mode toggle',
      'Contact section with social links and form',
    ],
    year: '2025',
  },
  {
    id: 'restaurant-website-online-menu',
    slug: 'restaurant-website-online-menu',
    category: 'service-site',
    categoryLabel: 'Website Development — Service / Restaurant Website',
    title: 'Restaurant Website with Online Menu System',
    shortDescription:
      'Multi-location restaurant chain website featuring a digital menu matrix, table booking, and Google Maps embed modules.',
    image:
      'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=800&h=500&fit=crop',
    technologies: [
      'HTML5',
      'CSS3',
      'JavaScript',
      'PHP (booking backend)',
      'WordPress CMS',
      'Google Maps API',
      'Figma',
    ],
    problemStatement:
      'A local restaurant chain had no online presence. Customers were unable to view menus, make reservations, or find location information -causing them to lose business to competitors with better web visibility.',
    solutionDescription:
      'MaVionix India Private Limited designed and developed a multi-location restaurant website featuring a digital menu system with categories and filters, an online booking inquiry form, a gallery section, and Google Maps integration for all locations.',
    outcomes: [
      'Within 2 months of launch, the restaurant reported a 45% increase in walk-in customers who found them via Google',
      'Online booking inquiries averaged 30 per week',
      'The menu system reduced direct phone calls for menu queries by 60%',
    ],
    features: [
      'Digital menu with category tabs and item search',
      'Online table booking inquiry form',
      'Photo gallery section for food and ambiance',
      'Multi-location pages with embedded Google Maps',
      'Social media feed integration',
      'Fully mobile-responsive and fast-loading',
    ],
    year: '2025',
  },
  {
    id: 'ai-customer-support-chatbot',
    slug: 'ai-customer-support-chatbot',
    category: 'chatbot',
    categoryLabel: 'AI Solutions — Enterprise Chatbot',
    title: 'AI-Powered Customer Support Chatbot',
    shortDescription:
      'NLP-powered automation bot for WhatsApp and web channels, equipped with API live order tracking and multilingual flows.',
    image:
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1000&h=625&fit=crop&q=85',
    technologies: [
      'Python (Rasa NLP)',
      'Node.js',
      'REST APIs',
      'MongoDB',
      'WhatsApp Business API',
      'React (chat widget)',
      'AWS Lambda',
    ],
    problemStatement:
      'A growing e-commerce company was overwhelmed by repetitive customer support queries -order status, return policies, and product inquiries -causing long wait times and customer dissatisfaction. Their human support team was unable to scale with demand.',
    solutionDescription:
      'MaVionix India Private Limited developed an NLP-powered AI chatbot integrated into the company\'s website and WhatsApp channel. The bot handles FAQs, order lookups via API integration, escalation to live agents, and multilingual support for English, Hindi, and Punjabi.',
    outcomes: [
      'The chatbot handled 73% of all incoming queries autonomously within the first month',
      'Average response time dropped from 4 hours to under 10 seconds',
      'Customer satisfaction scores improved by 41% and the support team\'s workload decreased by 60%',
    ],
    features: [
      'Natural language understanding with intent recognition',
      'Real-time order status lookup via e-commerce API',
      'Multilingual support (English, Hindi, Punjabi)',
      'Seamless escalation to human agent with conversation history',
      'Admin dashboard for chatbot training and analytics',
      'WhatsApp and website widget integration',
    ],
    year: '2025',
  },
  {
    id: 'lead-generation-chatbot-real-estate',
    slug: 'lead-generation-chatbot-real-estate',
    category: 'chatbot',
    categoryLabel: 'AI Solutions — Lead Generation Chatbot',
    title: 'Lead Generation Chatbot for Real Estate Platform',
    shortDescription:
      'Discovery flow qualifying chatbot featuring custom intent branching, CRM routing, and automated Twilio tracking updates.',
    image:
      'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=1000&h=625&fit=crop&q=85',
    technologies: [
      'Dialogflow (Google)',
      'React.js',
      'Node.js',
      'HubSpot CRM API',
      'Twilio SMS API',
      'Firebase',
    ],
    problemStatement:
      'A real estate firm needed an intelligent lead capture system on their website. Visitors were leaving without inquiring, and the sales team was spending excessive time qualifying unfit leads from generic contact forms.',
    solutionDescription:
      'MaVionix India Private Limited built a conversational lead qualification chatbot that guides website visitors through a discovery flow -capturing location preference, budget, property type, and contact details -then routes qualified leads directly to the appropriate sales agent via CRM.',
    outcomes: [
      'Lead capture rate increased by 55% compared to the previous contact form',
      'Sales team reported a 40% reduction in time spent on unqualified leads',
      'The chatbot generated 120 qualified property inquiries within the first 45 days of deployment',
    ],
    features: [
      'Conversational lead qualification flow with branching logic',
      'Dynamic property recommendation based on user inputs',
      'Automatic lead scoring and CRM integration',
      'SMS follow-up via Twilio after conversation completion',
      'Live agent handoff with full conversation transcript',
      'Embedded chat widget with custom branding',
    ],
    year: '2025',
  },
  {
    id: 'brand-identity-fintech-startup',
    slug: 'brand-identity-fintech-startup',
    category: 'branding',
    categoryLabel: 'Website Development — Web UI Visual System',
    title: 'Complete Web UI Visual System for FinTech Startup',
    shortDescription:
      'Full web interface design system including CSS color tokens, SVG iconography matrices, and interactive web presentation layouts.',
    image:
      'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=1000&h=625&fit=crop&q=85',
    technologies: [
      'Figma (design system & tokens)',
      'HTML5 / CSS3',
      'React Components',
      'SVG Icon Architecture',
    ],
    problemStatement:
      'A fintech startup launching a digital payments web platform lacked a cohesive interface identity. They required a structured web visual system, typography tokens, UI components, and an interactive presentation portal to establish credibility with investors and early users before launch.',
    solutionDescription:
      'MaVionix India Private Limited engineered a complete web UI visual system from scratch — including primary SVG marks, light/dark color palettes, typography scales, iconography sets, reusable web UI components, an interactive investor web deck, and a comprehensive design token documentation sheet.',
    outcomes: [
      'The startup successfully used the web presentation portal and UI assets in their Series A investor pitch, raising funding',
      'The web interface system was praised by their investor panel for its professional and trustworthy aesthetic',
      'Launch pages built with the new UI system achieved 3x higher engagement than their previous generic layouts',
    ],
    features: [
      'Primary SVG mark with light and dark variations',
      'Web color token palette with HEX, RGB, and CSS variables',
      'Typography system with primary and secondary web fonts',
      'Icon set in consistent line-art SVG style',
      'Interactive browser-based investor pitch template',
      '64-page digital UI guidelines documentation',
      'Responsive header and Open Graph web preview templates',
    ],
    year: '2025',
  },
  {
    id: 'social-media-content-suite-fashion',
    slug: 'social-media-content-suite-fashion',
    category: 'branding',
    categoryLabel: 'Website Development — E-Commerce Visual System',
    title: 'Storefront Visual & Landing Showcase Suite for Fashion Brand',
    shortDescription:
      'Multi-page web showcase system combining customizable product card templates with unified storefront visual presets.',
    image:
      'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&h=500&fit=crop',
    technologies: [
      'Figma (template system)',
      'Tailwind CSS',
      'React / Shopify Liquid',
      'Responsive Image Pipelines',
    ],
    problemStatement:
      'A fashion e-commerce brand was struggling with inconsistent product aesthetics across their storefront, campaign landing pages, and lookbook sections. Their product displays lacked cohesive styling, resulting in low engagement and an unpolished web perception.',
    solutionDescription:
      'MaVionix India Private Limited created a complete storefront visual and landing component system — including product showcase modules, promotional banner layouts, interactive carousel cards, and lookbook templates — all aligned to the web platform’s color palette and responsive grid.',
    outcomes: [
      'Landing page engagement rate improved from 1.2% to 4.8% within 60 days of implementing the new visual system',
      'Returning storefront visitors grew by 2,200 in 3 months',
      'Product click-through rates from lookbook sections to checkout pages increased by 67%',
    ],
    features: [
      '30 editable web product showcase card layouts',
      '15 promotional hero and banner templates',
      '8 responsive carousel layout components',
      'Vertical mobile lookbook page templates',
      'Interactive collection preview grid system',
      'Unified color-grading and responsive image preset pipeline',
    ],
    year: '2025',
  },
  {
    id: 'uiux-redesign-healthcare-portal',
    slug: 'uiux-redesign-healthcare-portal',
    category: 'uiux',
    categoryLabel: 'UI/UX Design -Web Application',
    title: 'UI/UX Redesign for Healthcare Patient Portal',
    shortDescription:
      'Comprehensive UX audit and interface design engineering optimized for appointment bookings and WCAG accessibility standards.',
    image:
      'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&h=500&fit=crop',
    technologies: [
      'Figma (wireframing, prototyping, design system)',
      'Adobe XD (legacy file migration)',
      'Miro (user journey mapping)',
    ],
    problemStatement:
      'A private hospital\'s patient portal had an outdated, confusing interface. Patients struggled to book appointments, access reports, and navigate billing -leading to high drop-off rates and an increase in front-desk queries that could have been handled digitally.',
    solutionDescription:
      'MaVionix India Private Limited conducted a full UX audit, user interviews, and redesigned the patient portal from scratch. The new design features a simplified navigation structure, an accessible appointment booking flow, a document download center, and a mobile-first responsive layout.',
    outcomes: [
      'Usability testing showed a 62% reduction in task completion time for appointment booking',
      'Post-launch, front-desk queries dropped by 44%',
      'Patient satisfaction scores for the digital experience improved from 3.1 to 4.6 out of 5 within the first quarter after launch',
    ],
    features: [
      'Full UX audit and heuristic evaluation report',
      'User journey maps and persona development',
      'Low and high-fidelity wireframes for all key flows',
      'Interactive Figma prototype with usability testing',
      'Accessible design (WCAG 2.1 AA compliant)',
      'Design system with components, tokens, and documentation',
      'Developer handoff documentation',
    ],
    year: '2025',
  },
  {
    id: 'mobile-ui-design-food-delivery',
    slug: 'mobile-ui-design-food-delivery',
    category: 'uiux',
    categoryLabel: 'Website Development — Responsive Web UI/UX',
    title: 'Mobile-First Ordering Web App UI for Food Delivery Startup',
    shortDescription:
      'End-to-end multi-screen responsive web interface overhaul prioritizing structured checkout micro-interactions and search components.',
    image:
      'https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&h=500&fit=crop',
    technologies: [
      'Figma (UI design and prototyping)',
      'Principle (micro-interaction prototyping)',
      'Zeplin (developer handoff)',
    ],
    problemStatement:
      'A food delivery startup had a functional backend but a poorly designed mobile-first ordering interface that frustrated users during checkout. The ordering flow had too many steps, restaurant discovery was confusing, and the visual design felt outdated.',
    solutionDescription:
      'MaVionix India Private Limited redesigned the entire ordering web UI — from onboarding to the order tracking screen. The new responsive design prioritizes visual hierarchy, reduces checkout to 3 steps, introduces smart search with filters, and implements a modern card-based discovery system.',
    outcomes: [
      'User experience ratings improved from 3.2 to 4.5 stars within 2 months of the UI relaunch',
      'Cart abandonment rate dropped by 38%',
      'Average order value increased by 22% due to improved upsell placement in the redesigned cart flow',
    ],
    features: [
      'Full responsive web UI redesign covering 28 screens',
      'Onboarding flow with personalization prompts',
      'Smart restaurant discovery with cuisine and rating filters',
      'Streamlined 3-step checkout with saved addresses',
      'Real-time order tracking screen with animated status',
      'Review and rating system UI',
      'Complete design system with color, typography, and components',
    ],
    year: '2025',
  },
  {
    id: 'fitness-tracking-mobile-app',
    slug: 'fitness-tracking-mobile-app',
    category: 'mobile',
    categoryLabel: 'Website Development & AI — Fitness Web Platform',
    title: 'Fitness Tracking Web App & AI Coaching Platform',
    shortDescription:
      'Responsive web application integrated with nutrition databases, progress analytics, and personalized AI recommendations.',
    image:
      'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=800&h=500&fit=crop',
    technologies: [
      'React / PWA',
      'Node.js',
      'Express.js',
      'PostgreSQL',
      'Firebase (notifications)',
      'RapidAPI (nutrition database)',
      'AI Recommendation Engine',
      'Figma',
    ],
    problemStatement:
      'A personal fitness brand wanted to extend their coaching business into a digital web platform. They needed a responsive web app where users could track workouts, log meals, follow structured fitness programs, and receive AI-based progress recommendations.',
    solutionDescription:
      'MaVionix India Private Limited developed a responsive Progressive Web App with a Node.js backend. The platform includes a workout logger, a nutrition diary with a food database API, a structured program library, web push reminders, and a personalized AI recommendation engine.',
    outcomes: [
      'The platform achieved 1,800 registered users in the first 30 days post-launch',
      'Monthly active users reached 1,200 by the 3rd month',
      'The fitness brand reported a 35% increase in their premium coaching subscriptions attributed to the platform’s upsell flow',
    ],
    features: [
      'Workout logging with exercise library and sets/reps/weight tracking',
      'Nutrition diary with calorie and macro tracking',
      'Structured fitness program library with weekly plans',
      'AI-based progress analysis and weekly recommendations',
      'Progress charts and body measurement tracker',
      'Web push notifications for workout reminders',
      'Milestone sharing dashboard',
    ],
    year: '2025',
  },
  {
    id: 'grocery-delivery-app',
    slug: 'grocery-delivery-app',
    category: 'mobile',
    categoryLabel: 'Website Development — Ordering Web Platform',
    title: 'Grocery Ordering Web Platform for Local Supermarket Chain',
    shortDescription:
      'Three-tier web software ecosystem integrating customer storefront, delivery web tools, and inventory dashboard controls.',
    image:
      'https://images.unsplash.com/photo-1548142813-c348350df52b?w=800&h=500&fit=crop',
    technologies: [
      'React / Progressive Web App',
      'Node.js',
      'MongoDB',
      'Google Maps API',
      'Stripe (payments)',
      'Firebase',
      'Socket.io (real-time tracking)',
    ],
    problemStatement:
      'A regional supermarket chain was losing customers to large online grocery platforms. They needed their own branded ordering web platform to offer home delivery and click-and-collect services, with real-time inventory and delivery tracking.',
    solutionDescription:
      'MaVionix India Private Limited built a full grocery delivery web ecosystem — a customer-facing storefront, a delivery partner web portal, and an admin dashboard. The customer interface features product browsing, smart search, slot-based delivery scheduling, and real-time order tracking.',
    outcomes: [
      'The supermarket recorded 800 online orders in the first 2 weeks',
      'Delivery capacity reached 95% utilization by week 4',
      'Customer retention through the web platform was 68% higher than in-store visits',
      'The chain expanded to 3 additional city zones within 3 months of launch',
    ],
    features: [
      'Product catalog with category browsing and smart search',
      'Real-time inventory sync with store management system',
      'Slot-based delivery scheduling with calendar UI',
      'Live order tracking with delivery partner GPS',
      'Multiple payment options: card, UPI, cash on delivery',
      'Loyalty points system and promotional coupon support',
      'Delivery partner web portal with route optimization',
    ],
    year: '2025',
  },
  {
    id: 'digital-marketing-campaign-edtech',
    slug: 'digital-marketing-campaign-edtech',
    category: 'marketing',
    categoryLabel: 'AI Solutions — Conversion & Lead Automation',
    title: 'AI Lead Nurturing & Conversion System for EdTech Brand',
    shortDescription:
      'Integrated acquisition and automation network linking landing pages, AI content workflows, and lead nurturing pipelines.',
    image:
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&h=500&fit=crop',
    technologies: [
      'React Landing Pages',
      'HubSpot (email automation)',
      'n8n Automation Pipelines',
      'OpenAI Content Workflows',
      'Technical Web SEO',
      'Google Analytics 4',
    ],
    problemStatement:
      'An EdTech startup offering online professional certification courses struggled with low enrollment despite having quality content. Their landing pages underperformed, follow-ups were manual, and organic traffic to their website was negligible.',
    solutionDescription:
      'MaVionix India Private Limited implemented a 90-day Website Development and AI Solutions workflow encompassing conversion-focused landing pages, technical website structure upgrades, AI-assisted content workflows, and automated lead nurturing sequences — all targeting working professionals aged 24–40.',
    outcomes: [
      'Course enrollments increased by 240% over the 90-day period',
      'Cost per lead dropped from Rs. 480 to Rs. 190 through ongoing funnel optimization',
      'Organic website traffic grew by 85% from the structured web content strategy',
      'Automated email open rate averaged 32%, with a 7.8% click-to-enrollment rate',
    ],
    features: [
      'Audience research and web conversion funnel mapping',
      'High-converting landing pages with A/B tested sections',
      'Automated CRM retargeting and follow-up triggers',
      'AI-assisted structured content workflow (12 briefs)',
      '8 structured technical-SEO web guides',
      '6-email automated drip sequence for lead nurturing',
      'Monthly analytics dashboard reporting with optimization notes',
    ],
    year: '2025',
  },
  {
    id: 'social-media-management-beauty',
    slug: 'social-media-management-beauty',
    category: 'marketing',
    categoryLabel: 'AI Solutions — Storefront & Engagement Automation',
    title: 'D2C Beauty Web Storefront & AI Engagement Workflow',
    shortDescription:
      'Automated customer engagement and storefront visual system connecting product discovery flows with AI-assisted responses.',
    image:
      'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&h=500&fit=crop',
    technologies: [
      'Shopify / React Web UI',
      'WhatsApp Business API',
      'n8n Automation',
      'Google Analytics 4',
      'AI Content Workflows',
    ],
    problemStatement:
      'A direct-to-consumer beauty brand had built a product line but had no structured digital engagement pipeline. Their web inquiries went unanswered for hours, and their product catalog lacked cohesive styling and automated follow-ups.',
    solutionDescription:
      'MaVionix India Private Limited built an integrated storefront visual upgrade and AI engagement automation pipeline — organizing product showcase pages, configuring AI-assisted reply flows, automating order notifications, and deploying analytics dashboards to track conversion performance.',
    outcomes: [
      'Monthly engaged storefront visitors grew from 800 to 8,400 in 4 months',
      'Average automated inquiry reach increased by 620%',
      'Repeat website traffic from automated follow-ups grew by 310%',
      'Two automated launch campaign flows generated Rs. 1.8 lakh in direct product sales within 3 weeks of going live',
    ],
    features: [
      '30-day automated engagement & content workflow calendar',
      'Consistent storefront product showcase templates',
      'Structured query routing and FAQ automation',
      'Interactive web lookbook modules',
      'Automated post-purchase follow-up triggers',
      'Dynamic product recommendation widgets',
      'Monthly analytics dashboard with growth metrics',
    ],
    year: '2025',
  },
  {
    id: 'technical-seo-legal-firm',
    slug: 'technical-seo-legal-firm',
    category: 'seo',
    categoryLabel: 'Website Development — Technical SEO & Performance',
    title: 'Technical Website Optimization Overhaul for Legal Services Firm',
    shortDescription:
      'Deep web engineering audit correcting Core Web Vitals, structural data schemas, and technical indexability.',
    image:
      'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=1000&h=625&fit=crop&q=85',
    technologies: [
      'Google Search Console',
      'Screaming Frog',
      'Yoast SEO',
      'Schema.org markup',
      'Core Web Vitals Tooling',
      'HTML5 / Next.js Optimization',
    ],
    problemStatement:
      'A law firm with 15 years of experience had virtually no organic search visibility. Their website had critical technical issues — slow load times, duplicate pages, missing meta tags, and no structured data — resulting in poor search index performance.',
    solutionDescription:
      'MaVionix India Private Limited performed a comprehensive Website Development technical audit and rebuild — fixing on-page and technical architecture issues, creating a clean URL and keyword structure, connecting AI-assisted resource templates, implementing schema markup, and configuring structured location pages.',
    outcomes: [
      'Organic search traffic increased by 310% within 6 months',
      'The firm achieved 14 first-page Google rankings for competitive legal keywords',
      'Local profile and office page views grew by 450%',
      'Client inquiry calls from organic search doubled within the first 4 months of launch',
    ],
    features: [
      'Full technical website audit with 60+ issue identification',
      'Site speed optimization (Core Web Vitals compliance)',
      'Meta title, description, and header tag optimization for 40 pages',
      'Schema markup for legal services, FAQs, and breadcrumbs',
      '10 structured resource page templates',
      'Dedicated location landing pages across 3 city offices',
      'Monthly technical health and index tracking',
    ],
    year: '2025',
  },
  {
    id: 'local-seo-dental-clinic',
    slug: 'local-seo-dental-clinic',
    category: 'seo',
    categoryLabel: 'Website Development — Multi-Location Web Pages',
    title: 'Multi-Location Web Architecture for Dental Clinic',
    shortDescription:
      'Location-aware website build configuring dedicated clinic landing pages, technical schemas, and automated review reminders.',
    image:
      'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&h=500&fit=crop',
    technologies: [
      'WordPress',
      'Yoast SEO',
      'Schema.org LocalBusiness',
      'Google Analytics 4',
      'Automated SMS / Email Triggers',
    ],
    problemStatement:
      'A dental clinic chain with 4 locations was not appearing clearly in local searches for queries like "dentist near me" or "teeth whitening in [city]". Walk-in patients discovering the clinics online were minimal.',
    solutionDescription:
      'MaVionix India Private Limited built location-specific Website Development infrastructure for all 4 clinics — including fast mobile landing pages, structured local schema markup, automated appointment inquiry forms, and post-visit review follow-up workflows.',
    outcomes: [
      'All 4 locations entered top local search visibility for their primary keywords within 3 months',
      'Organic walk-in appointments increased by 58% across all locations',
      'Patient reviews across Google grew from 42 to 210 with an average rating of 4.7 stars',
      'Local search impressions grew by 780%',
    ],
    features: [
      'Structured local schema and metadata across 4 locations',
      '4 dedicated location-specific landing pages',
      'Consistent NAP (Name, Address, Phone) site architecture',
      'Automated patient review follow-up email and SMS workflow',
      'Mobile-first appointment booking forms',
      '8 structured patient-info web page templates',
      'Monthly website traffic and conversion reporting',
    ],
    year: '2025',
  },
  {
    id: 'penetration-testing-fintech-app',
    slug: 'penetration-testing-fintech-app',
    category: 'cybersecurity',
    categoryLabel: 'Website Development — Web App Security Hardening',
    title: 'Web Application Security Audit & Hardening for FinTech App',
    shortDescription:
      'Pre-launch web security review, API hardening, and infrastructure configuration aligned with compliance guidelines.',
    image:
      'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1000&h=625&fit=crop&q=85',
    technologies: [
      'OWASP ZAP',
      'OWASP Top 10 framework',
      'AWS Security Hub',
      'Node.js Security Headers',
      'Cloudflare WAF',
    ],
    problemStatement:
      'A fintech company preparing for a compliance audit (PCI-DSS) needed a thorough security hardening review of their payment processing web application. Previous in-house checks had missed critical web vulnerabilities affecting sensitive financial data.',
    solutionDescription:
      'MaVionix India Private Limited conducted a comprehensive web application and API security hardening review as part of our Website Development engineering standards — identifying high-risk gaps, patching authentication flows, and delivering a prioritized remediation roadmap.',
    outcomes: [
      'MaVionix India Private Limited identified 3 critical and 7 high-severity web vulnerabilities including an SQL injection flaw and an insecure direct object reference exposing user financial data',
      'All issues were remediated prior to the PCI-DSS audit, which the company passed successfully',
      'The engagement prevented a potentially catastrophic data breach',
    ],
    features: [
      'Web application and endpoint security review',
      'OWASP Top 10 vulnerability remediation',
      'API authentication and authorization hardening',
      'Cloud web deployment audit (AWS)',
      'Detailed risk-rated engineering report',
      'Verified patch documentation for critical findings',
      'Remediation roadmap with developer guidance',
    ],
    year: '2025',
  },
  {
    id: 'cybersecurity-awareness-training',
    slug: 'cybersecurity-awareness-training',
    category: 'cybersecurity',
    categoryLabel: 'AI Solutions — Operations Portal & Enablement',
    title: 'Security Policy Portal & Team Enablement for SME',
    shortDescription:
      'Custom web learning portal and automated workflow monitoring designed to harden day-to-day operations.',
    image:
      'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1000&h=625&fit=crop&q=85',
    technologies: [
      'Custom LMS Web Portal',
      'Google Workspace Admin',
      'Microsoft 365 Configuration',
      'Automated Alert Workflows',
    ],
    problemStatement:
      'A mid-sized manufacturing company experienced a phishing incident that compromised 3 employee email accounts. The company lacked a central policy portal, structured onboarding workflows, and automated security checklists.',
    solutionDescription:
      'MaVionix India Private Limited built a custom internal LMS web portal with guided digital policy modules, automated MFA rollout checklists, escalation flowcharts, and scheduled team assessment workflows tailored to the company’s daily operations.',
    outcomes: [
      'Phishing simulation click rate dropped from 67% to 8% within 2 months of deploying the enablement portal',
      'The company successfully implemented MFA across all 80 employee accounts',
      'Zero security incidents were reported in the 6 months following deployment',
      'Staff awareness assessment scores improved from 31% to 87% inside the portal',
    ],
    features: [
      'Custom web-based onboarding & policy portal',
      'Interactive scenario assessment workflows',
      'Digital employee handbook and quick-reference sheets',
      'Password hygiene and MFA rollout checklist',
      'Automated incident escalation flowchart',
      'Scheduled refresher assessment triggers',
      'Admin progress reporting dashboard for management',
    ],
    year: '2025',
  },
  {
    id: 'bi-dashboard-retail-chain',
    slug: 'bi-dashboard-retail-chain',
    category: 'data-analytics',
    categoryLabel: 'AI Solutions — Business Intelligence',
    title: 'Business Intelligence Dashboard for Retail Chain',
    shortDescription:
      'Centralized automated data warehouse processing disjointed legacy operational logs into synchronized BI dashboards.',
    image:
      'https://images.unsplash.com/photo-1553877522-43269d4ea984?w=1000&h=625&fit=crop&q=85',
    technologies: [
      'Python (ETL pipelines)',
      'PostgreSQL',
      'Microsoft Power BI',
      'Azure Data Factory',
      'Power Query',
      'DAX',
      'REST APIs (POS integration)',
    ],
    problemStatement:
      'A retail chain with 12 stores was making inventory and pricing decisions based on intuition rather than data. They had years of sales data in disparate spreadsheets and a legacy POS system but no centralized reporting or analytical capability. Management had no visibility into which products, stores, or promotions were driving profitability.',
    solutionDescription:
      'MaVionix India Private Limited built a centralized business intelligence platform -integrating data from the POS system, inventory management software, and e-commerce store into a single data warehouse, then building interactive Power BI dashboards for sales, inventory, and marketing performance.',
    outcomes: [
      'Management identified Rs. 24 lakh worth of dead stock within the first month, enabling targeted clearance campaigns',
      'Inventory reorder accuracy improved by 43%, reducing both stockouts and overstock situations',
      'The top 3 underperforming stores were identified and operationally restructured, improving their combined revenue by 29% within one quarter',
    ],
    features: [
      'Automated ETL pipeline from 3 data sources to central data warehouse',
      'Real-time sales dashboard by store, product category, and time period',
      'Inventory turnover and dead stock identification dashboard',
      'Marketing campaign ROI tracking dashboard',
      'Customer purchase pattern analysis',
      'Automated weekly PDF report generation for management',
      'Role-based access control (store managers vs executives)',
    ],
    year: '2025',
  },
  {
    id: 'predictive-analytics-hr-workforce',
    slug: 'predictive-analytics-hr-workforce',
    category: 'data-analytics',
    categoryLabel: 'AI Solutions — Predictive AI',
    title: 'Predictive Analytics Model for HR & Workforce Planning',
    shortDescription:
      'Explainable machine learning modeling suite visualizing personnel attrition trends via interactive deployment panels.',
    image:
      'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=1000&h=625&fit=crop&q=85',
    technologies: [
      'Python (Scikit-learn, Pandas, NumPy)',
      'XGBoost',
      'Streamlit',
      'PostgreSQL',
      'Power BI',
      'Azure ML',
      'SHAP (explainability)',
    ],
    problemStatement:
      'A large BPO company was experiencing high employee attrition (28% annually), costing significant recruitment and training expenses. HR had no way to identify at-risk employees before they resigned, and workforce planning was reactive rather than proactive.',
    solutionDescription:
      'MaVionix India Private Limited developed a machine learning-based employee attrition prediction model trained on 3 years of HR data. The model identifies at-risk employees with a predictive confidence score, enabling HR to intervene proactively. A Streamlit dashboard was built for HR teams to access predictions and trends.',
    outcomes: [
      'Annual employee attrition dropped from 28% to 16% within 12 months of model deployment',
      'HR intervention success rate for at-risk employees was 62%',
      'The company estimated savings of Rs. 1.2 crore in recruitment and training costs in the first year',
      'The model achieved an AUC-ROC score of 0.91 on validation data',
    ],
    features: [
      'Data cleaning and feature engineering from 40+ HR data variables',
      'Attrition prediction model with 87% accuracy',
      'Explainable AI outputs via SHAP values (feature importance per employee)',
      'Real-time HR dashboard with at-risk employee flagging',
      'Departmental attrition trend analysis',
      'Recommendations engine for retention interventions',
      'Monthly model retraining pipeline',
    ],
    year: '2025',
  },
];

export const IMPACT_METRICS = [
  { id: 'projects', value: 150, suffix: '+', label: 'Projects Delivered' },
  { id: 'clients', value: 90, suffix: '+', label: 'Clients Served' },
  { id: 'industries', value: 15, suffix: '+', label: 'Industries Covered' },
  { id: 'uiux', value: 50, suffix: '+', label: 'Web UI/UX Builds Completed' },
  { id: 'ai', value: 25, suffix: '+', label: 'AI Solutions Built' },
  { id: 'mobile', value: 30, suffix: '+', label: 'Web & AI Systems Launched' },
  { id: 'delivery', value: 100, suffix: '%', label: 'On-Time Delivery Rate' },
  {
    id: 'satisfaction',
    value: 4.9,
    suffix: '/5',
    label: 'Client Satisfaction Score',
    decimals: 1,
  },
];

export const CLIENT_TESTIMONIALS = [
  {
    id: 'rajiv-pinnacle',
    quote:
      'Working with MaVionix India Private Limited was a game-changer for our business. They built us a corporate website that truly reflects our brand. Within 6 weeks of going live, we had new clients reaching out directly through the site — something we had never experienced before.',
    name: 'Rajiv Sharma',
    role: 'Managing Director',
    company: 'Pinnacle Consulting Group',
    rating: 4.9,
    serviceTag: 'Website Development',
    impactMetric: 'Leads in 6 Weeks',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&crop=faces&w=200&h=200&q=90',
    projectCategory: 'corporate',
  },
  {
    id: 'priya-bloom',
    quote:
      'We needed a full e-commerce store from scratch in under 3 weeks for our launch. MaVionix India Private Limited delivered on time, with a design our customers absolutely love. The cart and checkout flow is smooth, and we started getting orders on launch day itself.',
    name: 'Priya Mehta',
    role: 'Founder',
    company: 'Bloom Fashion Studio',
    rating: 4.6,
    serviceTag: 'Website Development',
    impactMetric: 'Day-1 Orders',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&crop=faces&w=200&h=200&q=90',
    projectCategory: 'ecommerce',
  },
  {
    id: 'ankit-restaurant',
    quote:
      'Our old website was just embarrassing. MaVionix India Private Limited redesigned it completely — clean, professional, mobile-ready. Our Google rankings improved noticeably, and we get a steady flow of booking inquiries through the site now. Highly recommend their team.',
    name: 'Ankit Verma',
    role: 'Owner',
    company: 'The Grand Spice Restaurant Chain',
    rating: 5,
    serviceTag: 'Website Development',
    impactMetric: 'Higher Rankings',
    avatar: 'https://images.unsplash.com/photo-1556157382-97eda2d62296?auto=format&fit=crop&crop=faces&w=200&h=200&q=90',
    projectCategory: 'service-site',
  },
  {
    id: 'neha-shopzen',
    quote:
      'The AI chatbot MaVionix India Private Limited built for us completely transformed our customer support. We went from 4-hour average response times to instant replies. Our team can now focus on complex cases while the bot handles everything routine. Outstanding work.',
    name: 'Neha Kapoor',
    role: 'Head of Operations',
    company: 'ShopZen E-Commerce',
    rating: 4.7,
    serviceTag: 'AI Solutions',
    impactMetric: 'Instant Replies',
    avatar: 'https://images.unsplash.com/photo-1548142813-c348350df52b?auto=format&fit=crop&crop=faces&w=200&h=200&q=90',
    projectCategory: 'chatbot',
  },
  {
    id: 'arjun-quickbite',
    quote:
      "MaVionix India Private Limited redesigned our mobile-first ordering web app UI and the results speak for themselves. Our user rating went from 3.2 to 4.5 stars in 2 months. Users love the new ordering flow and we've seen a clear uplift in order values. Very professional and co-operative team.",
    name: 'Arjun Singh',
    role: 'Co-Founder',
    company: 'QuickBite Food Delivery',
    rating: 4.8,
    serviceTag: 'Website Development',
    impactMetric: '4.5★ Rating',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&crop=faces&w=200&h=200&q=90',
    projectCategory: 'uiux',
  },
  {
    id: 'vikram-finedge',
    quote:
      'The web application security review MaVionix India Private Limited delivered was incredibly thorough. They found vulnerabilities our internal team had completely missed. Thanks to their work, we passed our PCI-DSS audit without a single finding. A genuinely expert web engineering team.',
    name: 'Vikram Patel',
    role: 'CTO',
    company: 'FinEdge Technologies',
    rating: 4.5,
    serviceTag: 'Website Development',
    impactMetric: 'Audit Passed',
    avatar: 'https://images.unsplash.com/photo-1504593811423-6dd665756598?auto=format&fit=crop&crop=faces&w=200&h=200&q=90',
    projectCategory: 'cybersecurity',
  },
  {
    id: 'hannah-medbridge',
    quote:
      'Their WhatsApp AI triage bot reduced patient wait times dramatically. Appointments sync straight into our schedule and routine clinic queries are answered accurately 24/7 with zero missed follow-ups.',
    name: 'Hannah Patel',
    role: 'COO',
    company: 'MedBridge Health',
    rating: 4.9,
    serviceTag: 'AI Solutions',
    impactMetric: '24/7 Triage',
    avatar: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&crop=faces&w=200&h=200&q=90',
    projectCategory: 'chatbot',
  },
  {
    id: 'siddharth-cartflow',
    quote:
      'Speed and UX polish were night and day after launch. Load time dropped to 1.4 seconds on mobile, product filtering feels instant, and our team can update pages in minutes without calling a developer.',
    name: 'Siddharth Rao',
    role: 'Founder',
    company: 'CartFlow Commerce',
    rating: 5,
    serviceTag: 'Website Development',
    impactMetric: '1.4s Mobile Load',
    avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?auto=format&fit=crop&crop=faces&w=200&h=200&q=90',
    projectCategory: 'ecommerce',
  },
  {
    id: 'rachel-cloudpulse',
    quote:
      'MaVionix India Private Limited paired a sharp product landing website with an AI lead-scoring assistant that qualifies inbound demos automatically. Demo bookings jumped 48% in two months while cutting manual follow-up work.',
    name: 'Rachel Lin',
    role: 'Head of Growth',
    company: 'CloudPulse AI',
    rating: 4.8,
    serviceTag: 'AI Solutions',
    impactMetric: '+48% Demo Leads',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&crop=faces&w=200&h=200&q=90',
    projectCategory: 'chatbot',
  },
];

export const WHY_CHOOSE_ITEMS = [
  {
    id: 'expertise',
    number: '01',
    title: 'Focused Expertise Across Two Core Services',
    description:
      'MaVionix India Private Limited brings deep, specialized expertise across AI Solutions and Website Development — delivering custom web platforms, UI/UX interfaces, intelligent chatbots, and workflow automation under one roof.',
    purpose:
      'To assure clients that MaVionix India Private Limited is a focused single-partner team delivering cohesive AI Solutions and Website Development without fragmented vendor management.',
  },
  {
    id: 'uiux',
    number: '02',
    title: 'Modern UI/UX Implementation',
    description:
      'MaVionix India Private Limited integrates design thinking into every web project. Our UI/UX process ensures that websites, dashboards, and AI interfaces are not just visually appealing but also intuitive, accessible, and conversion-focused.',
    purpose:
      'To deliver web products that users enjoy interacting with, resulting in better retention, higher conversion rates, and stronger brand perception.',
  },
  {
    id: 'performance',
    number: '03',
    title: 'Fast and Scalable Web Solutions',
    description:
      'We build with performance in mind. MaVionix India Private Limited websites and apps are optimized for speed using lazy loading, CDN delivery, code splitting, and asset compression.',
    purpose:
      'To ensure fast load times that benefit both users and search engine rankings, and infrastructure that scales with client business growth.',
  },
  {
    id: 'seo',
    number: '04',
    title: 'SEO-Optimized Development',
    description:
      'Every website MaVionix India Private Limited builds is developed with SEO best practices embedded from the ground up -including semantic HTML, optimized meta tags, schema markup, and Core Web Vitals compliance.',
    purpose:
      'To ensure that client websites gain maximum organic search visibility from day one of launch, reducing dependency on paid advertising.',
  },
  {
    id: 'delivery',
    number: '05',
    title: 'Client-Focused Delivery',
    description:
      'MaVionix India Private Limited follows an agile delivery model with regular milestones, transparent communication, and a dedicated project manager for each client engagement.',
    purpose:
      'To deliver projects on time, within scope, and with full post-launch support that gives clients confidence in MaVionix India Private Limited as a long-term technology partner.',
  },
];

export const IMPACT_METRICS_FOOTNOTE =
  'All metrics are cumulative across MaVionix India Private Limited engagements and verified through project delivery records.';

/** Resolves a project's filter group strictly into our two core services */
export function getProjectFilterGroup(category) {
  if (WEBSITE_PROJECT_CATEGORIES.includes(category)) return 'website-development';
  return 'ai-solutions';
}

export function getProjectsByCategory(categoryId) {
  if (!categoryId || categoryId === 'all') return PORTFOLIO_PROJECTS;
  if (categoryId === 'website-development' || categoryId === 'websites') {
    return PORTFOLIO_PROJECTS.filter((p) => WEBSITE_PROJECT_CATEGORIES.includes(p.category));
  }
  if (categoryId === 'ai-solutions') {
    return PORTFOLIO_PROJECTS.filter((p) => AI_SOLUTION_PROJECT_CATEGORIES.includes(p.category));
  }
  return PORTFOLIO_PROJECTS.filter((p) => p.category === categoryId);
}

export function getProjectBySlug(slug) {
  return PORTFOLIO_PROJECTS.find((p) => p.slug === slug) ?? null;
}
