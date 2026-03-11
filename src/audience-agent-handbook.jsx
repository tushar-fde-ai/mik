import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, AlertCircle, Send, TrendingUp, Sparkles, Copy, Check, ArrowUp, BarChart3, Calendar, Users, ShoppingCart, Settings, MessageCircle, RefreshCw } from 'lucide-react';

const AudienceAgentHandbook = () => {
  const [quizPrompt, setQuizPrompt] = useState('');
  const [quizResult, setQuizResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [copiedPrompts, setCopiedPrompts] = useState({});
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [activeSection, setActiveSection] = useState('intro');
  const [rulesView, setRulesView] = useState('general');
  const [convoTab, setConvoTab] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);

      const sections = ['intro', 'capabilities', 'usecases', 'corerules', 'conversations', 'bestpractices', 'section1', 'section2', 'section3', 'section4', 'section5', 'quickref', 'quiz'];
      const scrollPosition = window.scrollY + 200;

      const bestPracticesChildren = ['section1', 'section2', 'section3', 'section4', 'section5'];
      for (const sectionId of sections) {
        const element = document.getElementById(sectionId);
        if (element) {
          const { offsetTop, offsetHeight } = element;
          if (scrollPosition >= offsetTop && scrollPosition < offsetTop + offsetHeight) {
            setActiveSection(bestPracticesChildren.includes(sectionId) ? 'bestpractices' : sectionId);
            break;
          }
        }
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const analyzePrompt = (prompt) => {
    setIsAnalyzing(true);

    setTimeout(() => {
      let score = 50;
      let feedback = [];
      let positives = [];
      let warnings = [];
      let complexityFlags = {};

      const lowerPrompt = prompt.toLowerCase();
      const charCount = prompt.length;

      const CHAR_LIMIT_WARNING = 500;
      const CHAR_LIMIT_ERROR = 1500;

      const sectionMatches = prompt.match(/SECTION\s*\d+|SECTION\s*[A-Z]+\s*[–-]/gi) || [];
      const sectionCount = sectionMatches.length;

      const executionRulePatterns = /EXECUTION RULES|APPROVAL GATE|DO NOT BEGIN|STOP HERE|BEFORE PERFORMING|ASK FOR APPROVAL/gi;
      const executionRuleMatches = prompt.match(executionRulePatterns) || [];
      const hasExecutionRules = executionRuleMatches.length > 0;

      const definitionPatterns = /DEFINITION|DEFINE:|LOGIC|COHORT|LOYALTY SEGMENT|TIER|DATASET/gi;
      const definitionMatches = prompt.match(definitionPatterns) || [];
      const definitionCount = definitionMatches.length;

      const rulePatterns = /^\s*\d+\.\s+|^\s*[-•]\s+|\(\d+\)|criterion|criteria|condition|rule|filter|include only|exclude/gim;
      const ruleMatches = prompt.match(rulePatterns) || [];
      const ruleCount = ruleMatches.length;

      const objectivePatterns = /OBJECTIVE|ANALYSIS REQUIREMENTS|OUTPUT|ANALYSIS MODULE|REQUIREMENTS/gi;
      const objectiveMatches = prompt.match(objectivePatterns) || [];
      const objectiveCount = objectiveMatches.length;

      let complexityScore = 0;
      complexityScore += sectionCount * 15;
      complexityScore += hasExecutionRules ? 25 : 0;
      complexityScore += definitionCount * 8;
      complexityScore += Math.max(0, ruleCount - 3) * 5;
      complexityScore += Math.max(0, objectiveCount - 1) * 10;
      complexityScore += charCount > CHAR_LIMIT_ERROR ? 30 : (charCount > CHAR_LIMIT_WARNING ? 15 : 0);

      const isTooComplex = complexityScore >= 40 || sectionCount >= 2 || hasExecutionRules;

      let suggestedSubPrompts = 1;
      if (sectionCount >= 2) suggestedSubPrompts = Math.max(suggestedSubPrompts, sectionCount);
      if (definitionCount >= 3) suggestedSubPrompts = Math.max(suggestedSubPrompts, Math.ceil(definitionCount / 2));
      if (objectiveCount >= 2) suggestedSubPrompts = Math.max(suggestedSubPrompts, objectiveCount);
      if (ruleCount > 6) suggestedSubPrompts = Math.max(suggestedSubPrompts, Math.ceil(ruleCount / 3));

      complexityFlags = {
        charCount, charLimitWarning: CHAR_LIMIT_WARNING, charLimitError: CHAR_LIMIT_ERROR,
        sectionCount, ruleCount, definitionCount, objectiveCount,
        hasExecutionRules, isTooComplex, suggestedSubPrompts, complexityScore
      };

      if (isTooComplex) {
        score = 0;
        warnings.push({ type: 'error', title: 'Prompt Too Complex', message: 'This prompt contains too many sections, rules, or meta-instructions. The Analytics Agent works best with focused, single-objective prompts.' });
      }

      if (charCount > CHAR_LIMIT_ERROR) {
        score -= 30;
        warnings.push({ type: 'error', title: `Character Limit Exceeded (${charCount.toLocaleString()} / ${CHAR_LIMIT_ERROR} max)`, message: 'Your prompt is far too long. Break it into smaller, focused requests.' });
      } else if (charCount > CHAR_LIMIT_WARNING) {
        score -= 15;
        warnings.push({ type: 'warning', title: `Prompt Length Warning (${charCount.toLocaleString()} / ${CHAR_LIMIT_WARNING} recommended)`, message: 'Consider simplifying your prompt for better results.' });
      }

      if (sectionCount >= 2) {
        score -= 25;
        warnings.push({ type: 'error', title: `Multiple Sections Detected (${sectionCount} sections)`, message: 'Prompts with multiple SECTION headers are too complex. Each section should be a separate prompt.' });
      }

      if (ruleCount > 6) {
        score -= 15;
        warnings.push({ type: 'warning', title: `Too Many Rules (${ruleCount} rules detected)`, message: 'Keep prompts to 3-5 rules maximum. Complex logic should be broken into multiple prompts.' });
      } else if (ruleCount > 3) {
        feedback.push(`Consider simplifying: ${ruleCount} rules detected (3-5 recommended)`);
      }

      if (hasExecutionRules) {
        score -= 25;
        warnings.push({ type: 'error', title: 'Meta-Instructions Detected', message: 'Avoid execution rules, approval gates, and meta-instructions. The Analytics Agent works best with direct data requests.' });
      }

      if (definitionCount >= 3) {
        score -= 15;
        warnings.push({ type: 'warning', title: `Multiple Definitions (${definitionCount} found)`, message: 'Too many custom definitions. Define one concept per prompt, then reference it in follow-up prompts.' });
      }

      if (!isTooComplex) {
        // Analytics-specific positive indicators
        if (lowerPrompt.match(/compare|analyze|generate|show|calculate|break\s*down/)) {
          score += 10;
          positives.push('Clear analytical objective stated');
        }

        if (lowerPrompt.match(/q[1-4]\s*\d{4}|fy\d{2,4}|yoy|year.over.year|ytd|year.to.date/)) {
          score += 10;
          positives.push('Fiscal period or YoY comparison specified');
        }

        if (lowerPrompt.match(/\d+\s*(days?|weeks?|months?)|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec/)) {
          score += 10;
          positives.push('Specific timeframe included');
        }

        if (lowerPrompt.match(/department|category|segment|customer|income|band/)) {
          score += 5;
          positives.push('Relevant business dimension specified');
        }

        if (lowerPrompt.match(/table|chart|visualization|waterfall|donut|bar\s*chart|breakdown/)) {
          score += 5;
          positives.push('Output format specified');
        }

        if (lowerPrompt.match(/sales|units|customers|transactions|aov|aur|upt|growth|revenue/)) {
          score += 5;
          positives.push('Specific metrics referenced');
        }

        if (lowerPrompt.match(/new\s*customer|existing\s*customer|reactivated|loyalty|crafter/)) {
          score += 5;
          positives.push('Customer segment type specified');
        }

        // Negative indicators
        if (lowerPrompt.match(/maybe|perhaps|might/)) {
          score -= 10;
          feedback.push('Remove uncertain language (maybe, perhaps)');
        }

        if (lowerPrompt.match(/\bgood\b|\bbetter\b|\bbest\b/)) {
          score -= 10;
          feedback.push('Avoid vague qualifiers - be specific about metrics');
        }

        if (!lowerPrompt.match(/compare|analyze|generate|show|find|calculate|create|break|provide/)) {
          score -= 15;
          feedback.push('Start with a clear action verb (compare, analyze, generate, show)');
        }

        if (prompt.length < 20) {
          score -= 15;
          feedback.push('Prompt is too short - add more detail about time period, metrics, or breakdowns');
        }

        if (lowerPrompt.match(/everything|all\s*data|all\s*metrics|every\s*department/)) {
          score -= 10;
          feedback.push('Avoid asking for "everything" - specify which metrics or departments you need');
        }
      }

      score = Math.max(0, Math.min(100, score));

      let rating = 'Poor';
      let color = 'red';

      if (isTooComplex) {
        rating = 'Too Complex - Break Down Required';
        color = 'red';
      } else if (score >= 80) {
        rating = 'Excellent';
        color = 'green';
      } else if (score >= 60) {
        rating = 'Good';
        color = 'blue';
      } else if (score >= 40) {
        rating = 'Fair';
        color = 'yellow';
      } else {
        rating = 'Needs Improvement';
        color = 'red';
      }

      setQuizResult({ score, rating, color, feedback, positives, warnings, complexityFlags });
      setIsAnalyzing(false);
    }, 1000);
  };

  const copyPrompt = (promptId, text) => {
    navigator.clipboard.writeText(text);
    setCopiedPrompts(prev => ({ ...prev, [promptId]: true }));
    setTimeout(() => {
      setCopiedPrompts(prev => ({ ...prev, [promptId]: false }));
    }, 2000);
  };

  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId);
    if (element) {
      const offsetTop = element.offsetTop - 100;
      window.scrollTo({ top: offsetTop, behavior: 'smooth' });
    }
  };

  const PRIMARY = '#DA291C';

  const GRADIENT = 'linear-gradient(to right, #DA291C, #A81D13)';
  const GRADIENT_DIAGONAL = 'linear-gradient(to bottom right, #DA291C, #8B1510)';

  const tocItems = [
    { id: 'intro', label: 'Introduction' },
    { id: 'capabilities', label: 'Agent Capabilities' },
    { id: 'usecases', label: 'Use Cases' },
    { id: 'corerules', label: 'How the Agent Works' },
    { id: 'conversations', label: 'Course Correction' },
    { id: 'bestpractices', label: 'Prompting Best Practices' },
    { id: 'quickref', label: 'Quick Reference' },
    { id: 'quiz', label: 'Test Your Skills' }
  ];

  const useCases = [
    {
      title: "Campaign Performance Diagnosis & Root Cause Analysis",
      description: "Compare campaign performance across fiscal years, diagnose customer growth and sales variances, and identify root causes by department.",
      icon: <TrendingUp size={20} />,
      examplePrompt: "Compare the first three weeks of the FY25 Christmas Tree Campaign against the prior year's baseline. Highlight the total variance in Customer Growth and Sales."
    },
    {
      title: "Business & Customer Base Health KPIs",
      description: "Generate comprehensive business review metrics including customer counts, sales per transaction, matched sales percentages, and basis point variances across time periods.",
      icon: <BarChart3 size={20} />,
      examplePrompt: "Compare our Number of Customers and New Customers metrics for Q1 2024 against Q1 2025. Provide a breakdown of the totals, the year-over-year change, and the basis point variance in tabular format."
    },
    {
      title: "Sales Growth Decomposition: Waterfall Analysis",
      description: "Decompose sales growth into components - new/reactivated customer sales, existing customer count growth, trip frequency, AOV, AUR, and UPT contributions.",
      icon: <BarChart3 size={20} />,
      examplePrompt: "For Q4 2025, generate a YoY Sales Waterfall tree diagram."
    },
{
      title: "Departmental Core Performance Trends & KPIs",
      description: "Compare department-level performance across customer segments (New, Existing, Reactivated) for metrics like customer growth, sales growth, units growth, and AUR.",
      icon: <ShoppingCart size={20} />,
      examplePrompt: "Compare two departments: Party, Balloons for Q4 2024 and Q4 2025. Do a YoY growth comparison for each customer segment."
    },
    {
      title: "Basket Analysis",
      description: "Analyze transaction attach rates, AOV splits between primary and attached departments, and identify top cross-selling department combinations.",
      icon: <ShoppingCart size={20} />,
      examplePrompt: "For the Party department, generate a basket analysis visualization for 2025 YTD that includes: a donut chart showing the transaction attach rate, a donut chart showing AOV split, and a horizontal bar chart showing the top 10 attached classes by % of transactions."
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Top Header Bar */}
      <div className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img src="/td-logo.png" alt="Treasure Data" className="h-12" />
            <div className="h-8 w-px bg-slate-300"></div>
            <h1 className="text-xl font-semibold text-slate-900">
              Analytics Agent Prompting Guide
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <img src="/michaels_logo.png" alt="Michaels" className="h-24" />
          </div>
        </div>
      </div>

      {/* Subtitle Header */}
      <header className="text-white" style={{ background: GRADIENT }}>
        <div className="max-w-5xl mx-auto px-6 py-8">
          <h2 className="text-2xl font-semibold mb-2">
            Best Practices for Data Analysis & Insights
          </h2>
          <p className="text-red-100">Michaels AI Analytics Agent</p>
        </div>
      </header>

      {/* Main Content with Sidebar */}
      <div className="max-w-7xl mx-auto px-6 py-8 flex gap-8">
        {/* Table of Contents Sidebar */}
        <aside className="hidden lg:block w-64 flex-shrink-0">
          <div className="sticky top-24 bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h3 className="text-sm font-semibold text-slate-900 mb-4 uppercase tracking-wide">
              Table of Contents
            </h3>
            <nav className="space-y-2">
              {tocItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollToSection(item.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all ${
                    activeSection === item.id
                      ? 'text-white font-medium shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                  style={activeSection === item.id ? { backgroundColor: PRIMARY } : {}}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 space-y-8">

        {/* Introduction */}
        <section id="intro" className="bg-white rounded-xl shadow-sm p-8 border border-slate-200 hover-lift animate-fadeIn">
          <div className="flex items-center gap-3 mb-4">
            <Sparkles size={28} style={{ color: PRIMARY }} />
            <h2 className="text-2xl font-semibold text-slate-900">Introduction</h2>
          </div>
          <p className="text-slate-700 leading-relaxed mb-4">
            The Michaels AI Analytics Agent is a powerful tool for uncovering insights and making data-driven decisions. It provides deep-dive analysis and clear data visualizations tailored to your business. This guide will help you craft effective prompts to get the most out of the agent.
          </p>
          <p className="text-slate-700 leading-relaxed">
            The agent can perform a wide range of analyses beyond the specific use cases listed here, across any time period. The examples in this guide represent validated patterns, but you are encouraged to explore additional analytical questions as your needs evolve.
          </p>
        </section>

        {/* Agent Capabilities */}
        <section id="capabilities" className="bg-white rounded-xl shadow-sm p-8 border border-slate-200 hover-lift animate-fadeIn">
          <div className="flex items-center gap-3 mb-6">
            <BarChart3 size={28} style={{ color: PRIMARY }} />
            <h2 className="text-2xl font-semibold text-slate-900">Agent Capabilities & Defaults</h2>
          </div>
          <p className="text-slate-700 mb-6">
            Before you start prompting, it helps to understand what the agent knows and how it operates by default.
          </p>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-slate-50 rounded-lg p-5 border border-slate-200">
              <div className="flex items-center gap-2 mb-2">
                <BarChart3 size={18} style={{ color: PRIMARY }} />
                <h4 className="font-semibold text-slate-900">Analysis & Visualizations</h4>
              </div>
              <p className="text-sm text-slate-700">Deep-dive analysis and clear data visualizations tailored to your business needs.</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-5 border border-slate-200">
              <div className="flex items-center gap-2 mb-2">
                <Calendar size={18} style={{ color: PRIMARY }} />
                <h4 className="font-semibold text-slate-900">Fiscal Calendar Aligned</h4>
              </div>
              <p className="text-sm text-slate-700">All analyses default to your fiscal calendar. No need to specify fiscal vs. calendar year.</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-5 border border-slate-200">
              <div className="flex items-center gap-2 mb-2">
                <Users size={18} style={{ color: PRIMARY }} />
                <h4 className="font-semibold text-slate-900">Loyalty-Based by Default</h4>
              </div>
              <p className="text-sm text-slate-700">Analyses run on <code className="bg-white px-1.5 py-0.5 rounded text-xs border">loyalty_id</code> unless you specifically ask to switch to individual customer ID (<code className="bg-white px-1.5 py-0.5 rounded text-xs border">crafter_id</code>).</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-5 border border-slate-200">
              <div className="flex items-center gap-2 mb-2">
                <ShoppingCart size={18} style={{ color: PRIMARY }} />
                <h4 className="font-semibold text-slate-900">Campaign Calendar Enriched</h4>
              </div>
              <p className="text-sm text-slate-700">The agent is enriched with your marketing campaign calendar data. Ask about any campaign directly.</p>
            </div>
          </div>
          <div className="mt-4 bg-amber-50 border border-amber-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-1">
              <AlertCircle size={16} className="text-amber-600" />
              <span className="font-semibold text-amber-900 text-sm">Important Note</span>
            </div>
            <p className="text-sm text-amber-800">The agent works with raw CDP data. Financially extrapolated data is outside its scope.</p>
          </div>
        </section>

        {/* Use Cases */}
        <section id="usecases" className="bg-white rounded-xl shadow-sm p-8 border border-slate-200 hover-lift animate-fadeIn">
          <div className="flex items-center gap-3 mb-6">
            <TrendingUp size={28} style={{ color: PRIMARY }} />
            <h2 className="text-2xl font-semibold text-slate-900">Validated Use Cases</h2>
          </div>
          <p className="text-slate-700 mb-4">
            The following use cases have been validated and tested. Each includes example prompts you can adapt for your needs.
          </p>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles size={16} className="text-blue-600" />
              <span className="font-semibold text-blue-900 text-sm">Go Beyond the Basics</span>
            </div>
            <p className="text-sm text-blue-800">These are starting points - you can always ask follow-up "double click" questions to dig deeper. For example, split any analysis by week, drill into a specific department, compare additional time periods, or ask "why" behind a trend. The agent supports iterative exploration across any time period or dimension.</p>
          </div>
          <div className="space-y-4">
            {useCases.map((uc, idx) => (
              <div key={idx} className="border border-slate-200 rounded-lg p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3 mb-3">
                  <span className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold" style={{ backgroundColor: PRIMARY }}>
                    {idx + 1}
                  </span>
                  <div className="flex-1">
                    <h4 className="font-semibold text-slate-900 text-lg">{uc.title}</h4>
                    <p className="text-sm text-slate-600 mt-1">{uc.description}</p>
                  </div>
                </div>
                <div className="bg-green-50 rounded p-3 border border-green-200 relative group ml-11">
                  <p className="text-xs font-semibold text-green-700 mb-1">Example Prompt:</p>
                  <p className="text-sm text-slate-800 font-mono pr-8">"{uc.examplePrompt}"</p>
                  <button
                    onClick={() => copyPrompt(`uc-${idx}`, uc.examplePrompt)}
                    className="absolute top-2 right-2 p-1.5 rounded hover:bg-green-100 transition-colors opacity-0 group-hover:opacity-100"
                    title="Copy prompt"
                  >
                    {copiedPrompts[`uc-${idx}`] ? (
                      <Check size={16} className="text-green-600" />
                    ) : (
                      <Copy size={16} className="text-slate-600" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Core Rules */}
        <section id="corerules" className="bg-white rounded-xl shadow-sm p-8 border border-slate-200 hover-lift animate-fadeIn">
          <div className="flex items-center gap-3 mb-6">
            <Settings size={28} style={{ color: PRIMARY }} />
            <h2 className="text-2xl font-semibold text-slate-900">How the Agent Works</h2>
          </div>
          <p className="text-slate-700 mb-6">
            The Analytics Agent follows specific rules to ensure accurate, consistent results. Here's what you should know.
          </p>

          {/* Toggle */}
          <div className="flex gap-1 bg-slate-100 rounded-lg p-1 mb-6 w-fit">
            <button
              onClick={() => setRulesView('general')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                rulesView === 'general' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              General Overview
            </button>
            <button
              onClick={() => setRulesView('technical')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                rulesView === 'technical' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Technical Details
            </button>
          </div>

          {rulesView === 'general' ? (
            <div className="space-y-4">
              {[
                {
                  title: "Fiscal Calendar by Default",
                  description: "When you say \"Q4\" or \"2025\", the agent uses your company's fiscal calendar - not the standard calendar year. You don't need to specify this."
                },
                {
                  title: "Customer Segments Are Strictly Defined",
                  description: "\"New\", \"Existing\", and \"Reactivated\" customers follow specific business definitions with a 12-month lookback window. The agent enforces these consistently across all analyses."
                },
                {
                  title: "3-4 Departments at a Time",
                  description: "For department-level analysis with customer segment breakdowns (New/Existing/Reactivated), the agent handles up to 3-4 departments per request. For broader department overviews without segment breakdowns, it can cover more."
                },
                {
                  title: "Campaign-Aware",
                  description: "The agent has access to the full marketing campaign calendar. You can reference campaigns by name (e.g., \"Christmas Tree Campaign\", \"Halloween\") and it will automatically find the correct date ranges."
                },
                {
                  title: "Loyalty ID vs. Individual Customer ID",
                  description: "By default, analyses use loyalty_id for standard customer metrics. For department or category-level analysis, the agent may switch to individual customer ID (crafter_id) automatically."
                },
                {
                  title: "Interactive Visualizations",
                  description: "The agent can produce tables, waterfall diagrams, donut charts, bar charts, and full dashboards. Specify what you want to see and it will select the right visualization."
                }
              ].map((rule, idx) => (
                <div key={idx} className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                  <h4 className="font-semibold text-slate-900 mb-1">{rule.title}</h4>
                  <p className="text-sm text-slate-700">{rule.description}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {[
                {
                  title: "Customer Segmentation Logic",
                  description: "The agent uses a 12-month lookback window to classify customers. A customer with no transactions in the 12 months prior to the analysis period is \"New\" or \"Reactivated\" (based on lifetime history). Customers with prior-period activity are \"Existing\". Separate SQL templates are used for standard (loyalty_id) vs. department-level (crafter_id) segmentation."
                },
                {
                  title: "Divide & Conquer Query Strategy",
                  description: "Complex analyses are split into multiple parallel queries to avoid timeouts. Aggregate metrics, New segment, Existing segment, and Reactivated segment calculations are executed as separate, isolated queries - never combined into a single mega-query."
                },
                {
                  title: "Fiscal ID Resolution",
                  description: "Date filtering uses fiscal day IDs (DAY_IDNT) resolved from the bq_date_dim calendar table. The agent first resolves fiscal period boundaries, then uses those IDs for efficient range queries rather than joining the calendar table to transactions."
                },
                {
                  title: "ID Selection Rules",
                  description: "loyalty_id is used for standard customer analysis (total sales, AOV, customer counts). crafter_id is used for department/category-level analysis. The agent determines the correct ID based on your request context."
                },
                {
                  title: "Waterfall Analysis Guard",
                  description: "The waterfall / growth decomposition analysis (breaking down sales into customer count growth, trip frequency, AOV, AUR, UPT) is only triggered when explicitly requested with keywords like \"waterfall\", \"decomposition\", or \"growth tree\". Standard comparison requests use direct metric comparisons."
                },
                {
                  title: "Approximate Counting for Large Ranges",
                  description: "For analysis periods exceeding 3 months, the agent uses APPROX_DISTINCT() for customer counts to improve performance while maintaining accuracy within acceptable margins."
                },
                {
                  title: "14 Standard Business Metrics",
                  description: "The agent has predefined formulas for 14 standard customer metrics including: Number of Customers, New/Existing/Reactivated counts, Sales per Transaction, Transaction per Customer, Matched Sales %, Total Matched Sales, Sales per Customer (N&R and Existing), and Trans per Customer (N&R and Existing)."
                }
              ].map((rule, idx) => (
                <div key={idx} className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                  <h4 className="font-semibold text-slate-900 mb-1">{rule.title}</h4>
                  <p className="text-sm text-slate-700">{rule.description}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Course Correction & Conversations */}
        <section id="conversations" className="bg-white rounded-xl shadow-sm p-8 border border-slate-200 hover-lift animate-fadeIn">
          <div className="flex items-center gap-3 mb-6">
            <MessageCircle size={28} style={{ color: PRIMARY }} />
            <h2 className="text-2xl font-semibold text-slate-900">Course Correction & Clarifications</h2>
          </div>
          <p className="text-slate-700 mb-4">
            This is a conversational AI agent - you're not locked into the first result. You can always steer the analysis, ask for corrections, change formats, or request different breakdowns. Think of it as a conversation with an analyst, not a one-shot query tool.
          </p>

          <div className="grid md:grid-cols-3 gap-4 mb-8">
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <div className="flex items-center gap-2 mb-2">
                <RefreshCw size={18} style={{ color: PRIMARY }} />
                <h4 className="font-semibold text-slate-900 text-sm">Course Correct</h4>
              </div>
              <p className="text-xs text-slate-600">Ask the agent to redo an analysis with different parameters, fix errors, or adjust its approach.</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <div className="flex items-center gap-2 mb-2">
                <MessageCircle size={18} style={{ color: PRIMARY }} />
                <h4 className="font-semibold text-slate-900 text-sm">Human in the Loop</h4>
              </div>
              <p className="text-xs text-slate-600">If something looks off, tell the agent. Your feedback guides it toward more accurate results.</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle size={18} style={{ color: PRIMARY }} />
                <h4 className="font-semibold text-slate-900 text-sm">Start Fresh When Needed</h4>
              </div>
              <p className="text-xs text-slate-600">Switching to a different analysis stream? Start a new chat so past context doesn't interfere.</p>
            </div>
          </div>

          <h3 className="text-lg font-medium text-slate-800 mb-4">Example Conversations</h3>

          {/* Tabs */}
          <div className="flex gap-1 bg-slate-100 rounded-lg p-1 mb-4 flex-wrap">
            {[
              'Change Format',
              'Drill Deeper',
              'Correct Approach',
              'Start Fresh'
            ].map((label, idx) => (
              <button
                key={idx}
                onClick={() => setConvoTab(idx)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  convoTab === idx ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Conversation 1 */}
          {convoTab === 0 && (
            <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 animate-fadeIn">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Correcting the output format</p>
              <div className="space-y-3">
                <div className="flex justify-end">
                  <div className="rounded-2xl rounded-br-md px-4 py-2.5 max-w-[75%] text-sm text-white" style={{ backgroundColor: PRIMARY }}>
                    Compare Yarn and Party departments for Q4 2025 vs Q4 2024.
                  </div>
                </div>
                <div className="flex justify-start">
                  <div className="bg-white rounded-2xl rounded-bl-md px-4 py-2.5 max-w-[75%] text-sm text-slate-700 border border-slate-200 shadow-sm">
                    Here's the comparison with customer growth, sales, and units for both departments...
                    <span className="text-slate-400 italic"> [shows results]</span>
                  </div>
                </div>
                <div className="flex justify-end">
                  <div className="rounded-2xl rounded-br-md px-4 py-2.5 max-w-[75%] text-sm text-white" style={{ backgroundColor: PRIMARY }}>
                    Can you redo this as a side-by-side table instead, and add AUR as a metric?
                  </div>
                </div>
                <div className="flex justify-start">
                  <div className="bg-white rounded-2xl rounded-bl-md px-4 py-2.5 max-w-[75%] text-sm text-slate-700 border border-slate-200 shadow-sm">
                    Sure! Here's the reformatted side-by-side table with AUR included...
                    <span className="text-slate-400 italic"> [updated table]</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Conversation 2 */}
          {convoTab === 1 && (
            <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 animate-fadeIn">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Drilling deeper into results</p>
              <div className="space-y-3">
                <div className="flex justify-end">
                  <div className="rounded-2xl rounded-br-md px-4 py-2.5 max-w-[75%] text-sm text-white" style={{ backgroundColor: PRIMARY }}>
                    Show me customer growth for Q4 2025 YoY.
                  </div>
                </div>
                <div className="flex justify-start">
                  <div className="bg-white rounded-2xl rounded-bl-md px-4 py-2.5 max-w-[75%] text-sm text-slate-700 border border-slate-200 shadow-sm">
                    Q4 2025 saw 6.2% total customer growth YoY, driven by new (+5.6%) and reactivated (+9.1%) customers...
                    <span className="text-slate-400 italic"> [shows table]</span>
                  </div>
                </div>
                <div className="flex justify-end">
                  <div className="rounded-2xl rounded-br-md px-4 py-2.5 max-w-[75%] text-sm text-white" style={{ backgroundColor: PRIMARY }}>
                    Interesting. Can you break that down by week so I can see when the spike happened?
                  </div>
                </div>
                <div className="flex justify-start">
                  <div className="bg-white rounded-2xl rounded-bl-md px-4 py-2.5 max-w-[75%] text-sm text-slate-700 border border-slate-200 shadow-sm">
                    Here's the weekly breakdown for Q4 2025 customer growth...
                    <span className="text-slate-400 italic"> [weekly chart]</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Conversation 3 */}
          {convoTab === 2 && (
            <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 animate-fadeIn">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Correcting the analysis approach</p>
              <div className="space-y-3">
                <div className="flex justify-end">
                  <div className="rounded-2xl rounded-br-md px-4 py-2.5 max-w-[75%] text-sm text-white" style={{ backgroundColor: PRIMARY }}>
                    Analyze the Christmas Tree Campaign performance for FY25.
                  </div>
                </div>
                <div className="flex justify-start">
                  <div className="bg-white rounded-2xl rounded-bl-md px-4 py-2.5 max-w-[75%] text-sm text-slate-700 border border-slate-200 shadow-sm">
                    Here's the full campaign period analysis for the Christmas Tree Campaign...
                    <span className="text-slate-400 italic"> [shows full period results]</span>
                  </div>
                </div>
                <div className="flex justify-end">
                  <div className="rounded-2xl rounded-br-md px-4 py-2.5 max-w-[75%] text-sm text-white" style={{ backgroundColor: PRIMARY }}>
                    Actually, I only want the first three weeks compared against the prior year's baseline, not the full campaign period.
                  </div>
                </div>
                <div className="flex justify-start">
                  <div className="bg-white rounded-2xl rounded-bl-md px-4 py-2.5 max-w-[75%] text-sm text-slate-700 border border-slate-200 shadow-sm">
                    Got it - here's the first three weeks (Nov 1-21) of FY25 vs FY24...
                    <span className="text-slate-400 italic"> [corrected analysis]</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Conversation 4 - When to start fresh */}
          {convoTab === 3 && (
            <div className="bg-amber-50 rounded-xl p-5 border border-amber-200 animate-fadeIn">
              <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-3">When to start a new chat</p>
              <div className="space-y-3 mb-4">
                <div className="flex justify-end">
                  <div className="rounded-2xl rounded-br-md px-4 py-2.5 max-w-[75%] text-sm text-white" style={{ backgroundColor: PRIMARY }}>
                    We've been looking at Q4 department performance. Now I want to do a basket analysis for the Party department YTD.
                  </div>
                </div>
                <div className="flex justify-start">
                  <div className="bg-white rounded-2xl rounded-bl-md px-4 py-2.5 max-w-[75%] text-sm text-slate-700 border border-slate-200 shadow-sm">
                    <span className="text-slate-400 italic">[Agent may carry over Q4 context or department filters from the previous analysis, leading to unexpected results]</span>
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <AlertCircle size={16} className="text-amber-600 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-amber-800">
                  <span className="font-semibold">Tip:</span> If you're switching to a completely different type of analysis (e.g., from department trends to basket analysis, or from campaign diagnosis to income-level breakdowns), start a new chat. This ensures the agent doesn't carry over assumptions or filters from the previous conversation.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Best Practices Parent Section */}
        <div id="bestpractices" className="space-y-8">
          <div className="bg-white rounded-xl shadow-sm p-8 border border-slate-200 animate-fadeIn">
            <div className="flex items-center gap-3 mb-2">
              <Sparkles size={28} style={{ color: PRIMARY }} />
              <h2 className="text-2xl font-semibold text-slate-900">Agent Prompting Best Practices</h2>
            </div>
            <p className="text-slate-700">
              Follow these patterns to get accurate, useful results from the Analytics Agent.
            </p>
          </div>

        {/* Section 1: Clear Objectives */}
        <section id="section1" className="bg-white rounded-xl shadow-sm p-8 border border-slate-200 hover-lift animate-fadeIn">
          <h2 className="text-2xl font-semibold text-slate-900 mb-3">
            1. Start with Clear Objectives
          </h2>
          <p className="text-slate-700 mb-4">
            Every effective prompt begins with a clear action and specific parameters. Tell the agent exactly what analysis you want, for which time period, and which metrics or dimensions matter.
          </p>

          <div className="mb-6">
            <h3 className="text-lg font-medium text-slate-800 mb-2 flex items-center gap-2">
              <AlertCircle size={20} style={{ color: PRIMARY }} />
              Key Elements of a Good Prompt:
            </h3>
            <ul className="space-y-2 ml-7">
              <li className="text-slate-700">An action verb (compare, analyze, generate, show, calculate)</li>
              <li className="text-slate-700">Specific metrics (sales, customers, units, growth %)</li>
              <li className="text-slate-700">A defined time period (Q4 2025, FY25, Nov/Dec 2025, YTD)</li>
              <li className="text-slate-700">Relevant dimensions (department, customer segment, income band)</li>
            </ul>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-5 hover-lift transition-all">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle size={20} className="text-green-600" />
                <h4 className="font-semibold text-green-900">Good Prompt</h4>
              </div>
              <div className="bg-white rounded p-3 mb-3 border border-green-200 relative group">
                <p className="text-sm text-slate-800 font-mono pr-8">
                  "Compare two departments: Party, Balloons for Q4 2024 and Q4 2025. Do a YoY growth comparison for each customer segment."
                </p>
                <button
                  onClick={() => copyPrompt('s1-good', 'Compare two departments: Party, Balloons for Q4 2024 and Q4 2025. Do a YoY growth comparison for each customer segment.')}
                  className="absolute top-2 right-2 p-1.5 rounded hover:bg-green-100 transition-colors opacity-0 group-hover:opacity-100"
                  title="Copy prompt"
                >
                  {copiedPrompts['s1-good'] ? <Check size={16} className="text-green-600" /> : <Copy size={16} className="text-slate-600" />}
                </button>
              </div>
              <p className="text-sm text-green-800">
                Clear action (compare), specific departments, defined time periods, specifies customer segment breakdown.
              </p>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-lg p-5 hover-lift transition-all">
              <div className="flex items-center gap-2 mb-3">
                <XCircle size={20} className="text-red-600" />
                <h4 className="font-semibold text-red-900">Avoid This</h4>
              </div>
              <div className="bg-white rounded p-3 mb-3 border border-red-200">
                <p className="text-sm text-slate-800 font-mono">
                  "Show me how departments are doing and if things are getting better."
                </p>
              </div>
              <p className="text-sm text-red-800">
                No specific departments, no time period, no metrics defined, vague language ("things are getting better").
              </p>
            </div>
          </div>
        </section>

        {/* Section 2: Comparisons */}
        <section id="section2" className="bg-white rounded-xl shadow-sm p-8 border border-slate-200 hover-lift animate-fadeIn">
          <h2 className="text-2xl font-semibold text-slate-900 mb-3">
            2. Specify Comparisons & Breakdowns
          </h2>
          <p className="text-slate-700 mb-4">
            The agent excels at year-over-year comparisons, campaign vs. baseline analyses, and breakdowns by customer segments, departments, and income levels. Be explicit about what you want to compare.
          </p>

          <div className="mb-6">
            <h3 className="text-lg font-medium text-slate-800 mb-3">Comparison Patterns:</h3>
            <div className="bg-slate-50 rounded-lg p-4 space-y-2">
              {[
                "YoY comparisons: Specify both years explicitly (e.g., Q4 2024 vs Q4 2025)",
                "Campaign comparisons: Name the campaign and the baseline period",
                "Customer segment breakdowns: New, Existing, Reactivated customers",
                "Income band analysis: Specify the bands you want (<$50k, $50k-$75k, etc.)",
                "Basis point variance: Ask for bps when you need precise contribution analysis"
              ].map((step, idx) => (
                <div key={idx} className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 text-white rounded-full flex items-center justify-center text-sm font-semibold" style={{ backgroundColor: PRIMARY }}>
                    {idx + 1}
                  </span>
                  <p className="text-slate-700">{step}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-5 hover-lift transition-all">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle size={20} className="text-green-600" />
                <h4 className="font-semibold text-green-900">Good Comparison Prompt</h4>
              </div>
              <div className="bg-white rounded p-3 mb-3 border border-green-200 relative group">
                <p className="text-sm text-slate-800 font-mono whitespace-pre-line pr-8">
                  "Compare our Number of Customers and New Customers metrics for Q1 2024 against Q1 2025. Provide a breakdown of the totals, the year-over-year change, and the basis point variance in tabular format."
                </p>
                <button
                  onClick={() => copyPrompt('s2-good', 'Compare our Number of Customers and New Customers metrics for Q1 2024 against Q1 2025. Provide a breakdown of the totals, the year-over-year change, and the basis point variance in tabular format.')}
                  className="absolute top-2 right-2 p-1.5 rounded hover:bg-green-100 transition-colors opacity-0 group-hover:opacity-100"
                  title="Copy prompt"
                >
                  {copiedPrompts['s2-good'] ? <Check size={16} className="text-green-600" /> : <Copy size={16} className="text-slate-600" />}
                </button>
              </div>
              <p className="text-sm text-green-800">
                Specific metrics, explicit time periods for both years, requests YoY change and basis points, specifies tabular output.
              </p>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-lg p-5 hover-lift transition-all">
              <div className="flex items-center gap-2 mb-3">
                <XCircle size={20} className="text-red-600" />
                <h4 className="font-semibold text-red-900">Avoid This</h4>
              </div>
              <div className="bg-white rounded p-3 mb-3 border border-red-200">
                <p className="text-sm text-slate-800 font-mono">
                  "How are our customers trending? Are we growing?"
                </p>
              </div>
              <p className="text-sm text-red-800">
                No specific metrics, no time period, no comparison baseline, unclear what "growing" means.
              </p>
            </div>
          </div>
        </section>

        {/* Section 3: Visualizations */}
        <section id="section3" className="bg-white rounded-xl shadow-sm p-8 border border-slate-200 hover-lift animate-fadeIn">
          <h2 className="text-2xl font-semibold text-slate-900 mb-3">
            3. Request Visualizations Effectively
          </h2>
          <p className="text-slate-700 mb-4">
            The agent can generate tables, waterfall diagrams, donut charts, bar charts, and other visualizations. Specify the chart type and what data it should display.
          </p>

          <div className="mb-6">
            <h3 className="text-lg font-medium text-slate-800 mb-3">Visualization Types:</h3>
            <ul className="space-y-2 bg-slate-50 rounded-lg p-4">
              {[
                "Tables: Best for detailed metric comparisons, use for multi-metric views with YoY changes",
                "Waterfall diagrams: Perfect for decomposing sales growth into contributing factors",
                "Donut charts: Ideal for showing proportional splits (attach rates, AOV distribution)",
                "Bar charts: Great for ranking items (top departments, top attached classes)",
                "Side-by-side tables: Useful for comparing distributions across two dimensions"
              ].map((tip, idx) => (
                <li key={idx} className="text-slate-700 flex gap-2">
                  <span className="text-slate-900">&#8226;</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-5 hover-lift transition-all">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle size={20} className="text-green-600" />
                <h4 className="font-semibold text-green-900">Good Visualization Prompt</h4>
              </div>
              <div className="bg-white rounded p-3 mb-3 border border-green-200 relative group">
                <p className="text-sm text-slate-800 font-mono whitespace-pre-line pr-8">
                  "For the Party department, generate a basket analysis visualization for 2025 YTD that includes: 1. A donut chart showing the transaction attach rate (Party-only vs. transactions with attached departments) 2. A donut chart showing AOV split between Party and attached departments 3. A horizontal bar chart showing the top 10 attached classes by % of transactions"
                </p>
                <button
                  onClick={() => copyPrompt('s3-good', "For the Party department, generate a basket analysis visualization for 2025 YTD that includes: 1. A donut chart showing the transaction attach rate (Party-only vs. transactions with attached departments) 2. A donut chart showing AOV split between Party and attached departments 3. A horizontal bar chart showing the top 10 attached classes by % of transactions")}
                  className="absolute top-2 right-2 p-1.5 rounded hover:bg-green-100 transition-colors opacity-0 group-hover:opacity-100"
                  title="Copy prompt"
                >
                  {copiedPrompts['s3-good'] ? <Check size={16} className="text-green-600" /> : <Copy size={16} className="text-slate-600" />}
                </button>
              </div>
              <p className="text-sm text-green-800">
                Specifies department, time period, lists each visualization type with what data to show, numbered for clarity.
              </p>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-lg p-5 hover-lift transition-all">
              <div className="flex items-center gap-2 mb-3">
                <XCircle size={20} className="text-red-600" />
                <h4 className="font-semibold text-red-900">Avoid This</h4>
              </div>
              <div className="bg-white rounded p-3 mb-3 border border-red-200">
                <p className="text-sm text-slate-800 font-mono">
                  "Make some charts about the Party department performance."
                </p>
              </div>
              <p className="text-sm text-red-800">
                No chart types specified, no time period, no metrics defined, no data dimensions.
              </p>
            </div>
          </div>
        </section>

        {/* Section 4: Multi-Step Analysis */}
        <section id="section4" className="bg-white rounded-xl shadow-sm p-8 border border-slate-200 hover-lift animate-fadeIn">
          <h2 className="text-2xl font-semibold text-slate-900 mb-3">
            4. Chain Multi-Step Analyses
          </h2>
          <p className="text-slate-700 mb-4">
            For complex analyses, break your request into a series of focused prompts. The agent remembers context from earlier prompts in the same session, so you can build on previous results.
          </p>

          <div className="mb-6">
            <h3 className="text-lg font-medium text-slate-800 mb-3">Multi-Step Pattern:</h3>
            <div className="bg-slate-50 rounded-lg p-4 space-y-2">
              {[
                "Start with a focused data pull or single-metric comparison",
                "Reference previous results: \"Using the results from the previous queries...\"",
                "Progressively combine or refine: add metrics, add breakdowns, change dimensions",
                "End with summary or actionable output: consolidated tables, key takeaways"
              ].map((step, idx) => (
                <div key={idx} className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 text-white rounded-full flex items-center justify-center text-sm font-semibold" style={{ backgroundColor: PRIMARY }}>
                    {idx + 1}
                  </span>
                  <p className="text-slate-700">{step}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-green-50 border border-green-200 rounded-lg p-5 mb-4">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle size={20} className="text-green-600" />
              <h4 className="font-semibold text-green-900">Good Multi-Step Example</h4>
            </div>
            <div className="space-y-3">
              <div className="bg-white rounded p-3 border border-green-200 relative group">
                <p className="text-xs font-semibold text-green-700 mb-1">Prompt 1:</p>
                <p className="text-sm text-slate-800 font-mono pr-8">
                  "Compare our Number of Customers and New Customers metrics for Q1 2024 against Q1 2025. Provide a breakdown of the totals, the year-over-year change, and the basis point variance in tabular format."
                </p>
                <button
                  onClick={() => copyPrompt('s4-p1', 'Compare our Number of Customers and New Customers metrics for Q1 2024 against Q1 2025. Provide a breakdown of the totals, the year-over-year change, and the basis point variance in tabular format.')}
                  className="absolute top-2 right-2 p-1.5 rounded hover:bg-green-100 transition-colors opacity-0 group-hover:opacity-100"
                  title="Copy prompt"
                >
                  {copiedPrompts['s4-p1'] ? <Check size={16} className="text-green-600" /> : <Copy size={16} className="text-slate-600" />}
                </button>
              </div>
              <div className="bg-white rounded p-3 border border-green-200 relative group">
                <p className="text-xs font-semibold text-green-700 mb-1">Prompt 2 (builds on Prompt 1):</p>
                <p className="text-sm text-slate-800 font-mono pr-8">
                  "Using the results from the previous queries, combine all metrics into a single summary table showing Q1 2024, Q1 2025, YoY Change, and Basis Point Variance for each of the following metrics: Number of Customers, New Customers, Existing Customers, Reactivated Customers, Sales per Transaction, % Transaction per Customer, % of Matched Sales, Total Matched Sales."
                </p>
                <button
                  onClick={() => copyPrompt('s4-p2', 'Using the results from the previous queries, combine all metrics into a single summary table showing Q1 2024, Q1 2025, YoY Change, and Basis Point Variance for each of the following metrics: Number of Customers, New Customers, Existing Customers, Reactivated Customers, Sales per Transaction, % Transaction per Customer, % of Matched Sales, Total Matched Sales.')}
                  className="absolute top-2 right-2 p-1.5 rounded hover:bg-green-100 transition-colors opacity-0 group-hover:opacity-100"
                  title="Copy prompt"
                >
                  {copiedPrompts['s4-p2'] ? <Check size={16} className="text-green-600" /> : <Copy size={16} className="text-slate-600" />}
                </button>
              </div>
            </div>
            <p className="text-sm text-green-800 mt-3">
              First prompt gets targeted data. Second prompt references results and builds a comprehensive summary with additional metrics.
            </p>
          </div>

          <div className="bg-red-50 border border-red-200 rounded-lg p-5">
            <div className="flex items-center gap-2 mb-3">
              <XCircle size={20} className="text-red-600" />
              <h4 className="font-semibold text-red-900">Avoid This: Everything in One Prompt</h4>
            </div>
            <div className="bg-white rounded p-3 border border-red-200">
              <p className="text-sm text-slate-800 font-mono">
                "Compare all customer metrics for Q1 including total customers, new, existing, reactivated, sales per transaction, matched sales, transaction frequency, sales per customer for both N&R and existing, and show the YoY change and basis points for all of them, and also add department breakdowns and income band analysis."
              </p>
            </div>
            <p className="text-sm text-red-800 mt-3">
              Too many objectives in one prompt. Break this into focused requests and build up progressively.
            </p>
          </div>
        </section>

        {/* Section 5: Do's and Don'ts */}
        <section id="section5" className="bg-white rounded-xl shadow-sm p-8 border border-slate-200 hover-lift animate-fadeIn">
          <div className="flex items-center gap-3 mb-3">
            <AlertCircle className="text-orange-600" size={28} />
            <h2 className="text-2xl font-semibold text-slate-900">
              5. Prompting Do's & Don'ts
            </h2>
          </div>
          <p className="text-slate-700 mb-6">
            Follow these patterns to get the best results from the Analytics Agent.
          </p>

          {/* Do's */}
          <div className="mb-8">
            <h3 className="text-lg font-medium text-slate-800 mb-4 flex items-center gap-2">
              <CheckCircle size={20} className="text-green-600" />
              Do's
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              {[
                { title: "Be Specific About Time Periods", description: "Use fiscal quarters (Q4 2025), fiscal year notation (FY25), or specific date ranges (Nov 1 - Nov 21)." },
                { title: "Name Your Metrics", description: "Ask for specific KPIs: customer growth %, sales growth %, units growth, AUR, AOV, UPT, attach rate." },
                { title: "Specify Customer Segments", description: "Be explicit: New Customers, Existing Customers, Reactivated Customers, or Total." },
                { title: "Request Specific Output Formats", description: "Ask for tabular format, side-by-side tables, waterfall diagrams, donut charts, or bar charts." },
                { title: "Use Numbered Lists", description: "When requesting multiple items in one prompt, use numbered lists to keep it organized." },
                { title: "Reference Previous Results", description: "Say \"Using the results from the previous queries...\" to build on prior analysis." }
              ].map((item, idx) => (
                <div key={idx} className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <h4 className="font-semibold text-green-900 mb-1">{item.title}</h4>
                  <p className="text-sm text-green-800">{item.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Don'ts */}
          <div className="mb-8">
            <h3 className="text-lg font-medium text-slate-800 mb-4 flex items-center gap-2">
              <XCircle size={20} className="text-red-600" />
              Don'ts
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              {[
                { title: "Don't Use Vague Language", description: "Avoid \"how are things going\", \"show me trends\", \"are we doing better\" without specifying metrics or periods." },
                { title: "Don't Ask for Everything at Once", description: "Instead of one massive prompt, break complex analyses into 2-3 focused prompts that build on each other." },
                { title: "Don't Use Meta-Instructions", description: "Avoid phrases like 'EXECUTION RULES', 'STOP HERE', 'APPROVAL GATE'. Just ask your data question directly." },
                { title: "Don't Ask for Financial Extrapolations", description: "The agent works with raw CDP data. It cannot provide financially extrapolated projections or forecasts." },
                { title: "Don't Assume Calendar Year", description: "The agent defaults to your fiscal calendar. If you need calendar year data, specify it explicitly." },
                { title: "Don't Forget to Specify Departments", description: "When asking about department performance, name the specific departments rather than saying 'all departments'." }
              ].map((item, idx) => (
                <div key={idx} className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <h4 className="font-semibold text-red-900 mb-1">{item.title}</h4>
                  <p className="text-sm text-red-800">{item.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* When to Break Down */}
          <div>
            <h3 className="text-lg font-medium text-slate-800 mb-3">When to Break Down Prompts</h3>
            <p className="text-slate-600 mb-3">If your prompt has any of these, split it into multiple focused prompts:</p>
            <ul className="space-y-2 bg-orange-50 border border-orange-200 rounded-lg p-4">
              {[
                "More than 5 different metrics or KPIs requested at once",
                "Multiple analysis types combined (e.g., waterfall + basket analysis + income breakdown)",
                "Department comparisons across more than 3-4 departments",
                "Custom definitions for cohorts or segments inline",
                "Both detailed breakdowns and high-level summaries in one request"
              ].map((item, idx) => (
                <li key={idx} className="text-orange-800 flex gap-2">
                  <span className="text-orange-600 font-bold">!</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        </div>
        {/* End Best Practices */}

        {/* Quick Reference */}
        <section id="quickref" className="rounded-xl shadow-lg p-8 text-white hover-lift animate-fadeIn" style={{ background: GRADIENT_DIAGONAL }}>
          <h2 className="text-2xl font-semibold mb-4">
            Quick Reference: Prompt Structure Template
          </h2>
          <div className="space-y-3">
            {[
              "Start with a clear action verb (compare, analyze, generate, show, calculate)",
              "Specify the time period using fiscal notation (Q4 2025, FY25, YTD)",
              "Name exact metrics (customer growth %, sales, units, AUR, AOV, attach rate)",
              "Define dimensions and breakdowns (by department, by customer segment, by income band)",
              "Specify output format (table, waterfall, donut chart, bar chart, side-by-side)",
              "For multi-step: reference previous results and build progressively",
              "Keep each prompt focused on one analytical objective"
            ].map((item, idx) => (
              <div key={idx} className="flex gap-3 items-start animate-slideIn" style={{ animationDelay: `${idx * 0.1}s` }}>
                <span className="flex-shrink-0 w-7 h-7 text-sm font-bold rounded-full flex items-center justify-center hover:scale-110 transition-transform bg-white" style={{ color: PRIMARY }}>
                  {idx + 1}
                </span>
                <p className="text-red-50 pt-1">{item}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Interactive Quiz Section */}
        <section id="quiz" className="rounded-xl shadow-lg p-8 text-white hover-lift animate-fadeIn" style={{ background: GRADIENT_DIAGONAL }}>
          <div className="flex items-center gap-3 mb-4">
            <TrendingUp size={28} className="animate-bounce-subtle" />
            <h2 className="text-2xl font-semibold">Test Your Prompt Skills</h2>
          </div>
          <p className="text-red-100 mb-6">
            Enter a prompt below and get instant feedback on its quality for analytics requests
          </p>

          <div className="bg-white rounded-lg p-6 shadow-xl">
            <textarea
              value={quizPrompt}
              onChange={(e) => setQuizPrompt(e.target.value)}
              placeholder="Example: Compare customer growth for the Yarn and Party departments in Q4 2025 vs Q4 2024, broken down by New, Existing, and Total customers..."
              className="w-full h-32 p-4 border-2 border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 resize-none transition-all"
              style={{ '--tw-ring-color': PRIMARY }}
              onFocus={(e) => { e.target.style.borderColor = PRIMARY; }}
              onBlur={(e) => { e.target.style.borderColor = ''; }}
            />

            <button
              onClick={() => analyzePrompt(quizPrompt)}
              disabled={!quizPrompt.trim() || isAnalyzing}
              className="mt-4 w-full flex items-center justify-center gap-2 px-6 py-3 text-white rounded-lg hover:shadow-lg disabled:bg-slate-300 disabled:cursor-not-allowed transition-all font-medium transform hover:scale-[1.02] active:scale-[0.98]"
              style={{ backgroundColor: !quizPrompt.trim() || isAnalyzing ? undefined : PRIMARY }}
            >
              {isAnalyzing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Analyzing...
                </>
              ) : (
                <>
                  <Send size={20} />
                  Analyze Prompt
                </>
              )}
            </button>

            {quizResult && (
              <div className="mt-6 space-y-4 animate-fadeIn">
                {quizResult.warnings && quizResult.warnings.filter(w => w.type === 'error').length > 0 && (
                  <div className="bg-red-50 border-2 border-red-300 rounded-lg p-5">
                    <h4 className="font-semibold text-red-900 mb-3 flex items-center gap-2">
                      <XCircle size={20} />
                      Critical Issues Detected
                    </h4>
                    <ul className="space-y-3">
                      {quizResult.warnings.filter(w => w.type === 'error').map((warning, idx) => (
                        <li key={idx} className="text-red-800">
                          <span className="font-semibold block">{warning.title}</span>
                          <span className="text-sm">{warning.message}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {quizResult.warnings && quizResult.warnings.filter(w => w.type === 'warning').length > 0 && (
                  <div className="bg-orange-50 border border-orange-300 rounded-lg p-5">
                    <h4 className="font-semibold text-orange-900 mb-3 flex items-center gap-2">
                      <AlertCircle size={20} />
                      Warnings
                    </h4>
                    <ul className="space-y-3">
                      {quizResult.warnings.filter(w => w.type === 'warning').map((warning, idx) => (
                        <li key={idx} className="text-orange-800">
                          <span className="font-semibold block">{warning.title}</span>
                          <span className="text-sm">{warning.message}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {quizResult.complexityFlags && (
                  <div className="bg-slate-100 border border-slate-300 rounded-lg p-5">
                    <h4 className="font-semibold text-slate-900 mb-3">Prompt Analysis</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                      <div className={`p-3 rounded-lg ${
                        quizResult.complexityFlags.charCount > quizResult.complexityFlags.charLimitError ? 'bg-red-100 text-red-800' :
                        quizResult.complexityFlags.charCount > quizResult.complexityFlags.charLimitWarning ? 'bg-orange-100 text-orange-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        <div className="font-semibold">Characters</div>
                        <div className="text-lg font-bold">{quizResult.complexityFlags.charCount.toLocaleString()}</div>
                        <div className="text-xs opacity-75">max {quizResult.complexityFlags.charLimitError}</div>
                      </div>
                      <div className={`p-3 rounded-lg ${
                        quizResult.complexityFlags.ruleCount > 6 ? 'bg-red-100 text-red-800' :
                        quizResult.complexityFlags.ruleCount > 3 ? 'bg-orange-100 text-orange-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        <div className="font-semibold">Rules</div>
                        <div className="text-lg font-bold">{quizResult.complexityFlags.ruleCount}</div>
                        <div className="text-xs opacity-75">max 5</div>
                      </div>
                      <div className={`p-3 rounded-lg ${
                        quizResult.complexityFlags.sectionCount >= 2 ? 'bg-red-100 text-red-800' :
                        quizResult.complexityFlags.sectionCount === 1 ? 'bg-orange-100 text-orange-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        <div className="font-semibold">Sections</div>
                        <div className="text-lg font-bold">{quizResult.complexityFlags.sectionCount}</div>
                        <div className="text-xs opacity-75">max 0</div>
                      </div>
                      <div className={`p-3 rounded-lg ${
                        quizResult.complexityFlags.definitionCount >= 3 ? 'bg-red-100 text-red-800' :
                        quizResult.complexityFlags.definitionCount >= 2 ? 'bg-orange-100 text-orange-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        <div className="font-semibold">Definitions</div>
                        <div className="text-lg font-bold">{quizResult.complexityFlags.definitionCount}</div>
                        <div className="text-xs opacity-75">max 2</div>
                      </div>
                    </div>
                    {quizResult.complexityFlags.hasExecutionRules && (
                      <div className="mt-3 p-2 bg-red-100 text-red-800 rounded text-sm flex items-center gap-2">
                        <XCircle size={16} />
                        Contains meta-instructions (EXECUTION RULES, APPROVAL GATE, etc.)
                      </div>
                    )}
                  </div>
                )}

                {quizResult.complexityFlags && quizResult.complexityFlags.suggestedSubPrompts > 1 && (
                  <div className="bg-blue-50 border border-blue-300 rounded-lg p-5">
                    <h4 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
                      <Sparkles size={20} />
                      Suggested Breakdown
                    </h4>
                    <p className="text-blue-800 mb-3">
                      This prompt should be broken into approximately {quizResult.complexityFlags.suggestedSubPrompts} separate prompts for better results.
                    </p>
                    <div className="text-sm text-blue-700 bg-blue-100 rounded p-3">
                      <p className="font-medium mb-2">Recommended approach:</p>
                      <ol className="list-decimal list-inside space-y-1">
                        {quizResult.complexityFlags.sectionCount >= 2 && <li>Separate each SECTION into its own prompt</li>}
                        {quizResult.complexityFlags.definitionCount >= 2 && <li>Define one concept at a time, then reference in follow-ups</li>}
                        {quizResult.complexityFlags.ruleCount > 5 && <li>Group related rules (3-5 max) into separate prompts</li>}
                        {quizResult.complexityFlags.hasExecutionRules && <li>Remove meta-instructions and use direct data requests</li>}
                        <li>Start with the simplest query, then refine iteratively</li>
                      </ol>
                    </div>
                  </div>
                )}

                <div className="bg-slate-50 rounded-lg p-6 border-2 border-slate-200">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-slate-700 font-medium">Prompt Quality Score</span>
                    <span className={`text-3xl font-bold ${
                      quizResult.color === 'green' ? 'text-green-600' :
                      quizResult.color === 'blue' ? 'text-blue-600' :
                      quizResult.color === 'yellow' ? 'text-yellow-600' :
                      'text-red-600'
                    }`}>
                      {quizResult.score}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-3 mb-2">
                    <div
                      className={`h-3 rounded-full transition-all duration-1000 ${
                        quizResult.color === 'green' ? 'bg-green-600' :
                        quizResult.color === 'blue' ? 'bg-blue-600' :
                        quizResult.color === 'yellow' ? 'bg-yellow-600' :
                        'bg-red-600'
                      }`}
                      style={{ width: `${quizResult.score}%` }}
                    ></div>
                  </div>
                  <p className={`text-center font-semibold ${
                    quizResult.color === 'green' ? 'text-green-700' :
                    quizResult.color === 'blue' ? 'text-blue-700' :
                    quizResult.color === 'yellow' ? 'text-yellow-700' :
                    'text-red-700'
                  }`}>
                    {quizResult.rating}
                  </p>
                </div>

                {!quizResult.complexityFlags?.isTooComplex && quizResult.positives.length > 0 && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-5 hover-lift transition-all">
                    <h4 className="font-semibold text-green-900 mb-3 flex items-center gap-2">
                      <CheckCircle size={20} />
                      Strengths
                    </h4>
                    <ul className="space-y-2">
                      {quizResult.positives.map((positive, idx) => (
                        <li key={idx} className="text-green-800 flex gap-2">
                          <span>&#10003;</span>
                          <span>{positive}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {!quizResult.complexityFlags?.isTooComplex && quizResult.positives.length === 0 && (
                  <div className="bg-slate-100 border border-slate-300 rounded-lg p-5">
                    <p className="text-slate-700">No specific strengths detected. Try including clear objectives, timeframes, and specific metrics.</p>
                  </div>
                )}

                {quizResult.feedback.length > 0 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-5">
                    <h4 className="font-semibold text-amber-900 mb-3 flex items-center gap-2">
                      <AlertCircle size={20} />
                      Areas for Improvement
                    </h4>
                    <ul className="space-y-2">
                      {quizResult.feedback.map((item, idx) => (
                        <li key={idx} className="text-amber-800 flex gap-2">
                          <span>&#8226;</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {!quizResult.complexityFlags?.isTooComplex && quizResult.feedback.length === 0 && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-5 hover-lift transition-all">
                    <p className="text-green-800 font-medium">Great prompt! No major improvements needed.</p>
                  </div>
                )}

                <p className="text-center text-slate-600 text-sm pt-2">
                  Try another prompt to practice!
                </p>
              </div>
            )}
          </div>
        </section>

        </main>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-5xl mx-auto px-6 py-6">
          <div className="flex items-center justify-center gap-3">
            <p className="text-center text-slate-600 text-sm">
              For any support contact{' '}
              <a
                href="mailto:tushar.badhwar@treasure-data.com"
                className="font-medium underline"
                style={{ color: PRIMARY }}
              >
                Tushar
              </a>
              {' '}- Forward Deployed Engineering
            </p>
            <img src="/td-logo.png" alt="Treasure Data" className="h-8" />
          </div>
        </div>
      </footer>

      {/* Scroll to Top Button */}
      {showScrollTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-8 right-8 p-3 text-white rounded-full shadow-lg hover:shadow-xl transition-all transform hover:scale-110 active:scale-95 animate-fadeIn z-50"
          style={{ backgroundColor: PRIMARY }}
          aria-label="Scroll to top"
        >
          <ArrowUp size={24} />
        </button>
      )}
    </div>
  );
};

export default AudienceAgentHandbook;
