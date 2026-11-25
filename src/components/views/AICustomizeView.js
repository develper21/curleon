import { html, css, LitElement } from '../../assets/lit-core-2.7.4.min.js';
import { unifiedPageStyles } from './sharedPageStyles.js';

const MAX_RESUME_FILE_SIZE = 10 * 1024 * 1024;

const SECTION_PATTERNS = [
    { key: 'summary', regex: /^(?:professional\s+)?(?:summary|profile|objective|about(?:\s+me)?|career\s+summary)$/i },
    { key: 'skills', regex: /^(?:technical\s+)?(?:skills|core\s+competencies|competencies|technologies|tech\s+stack|tools(?:\s*&\s*technologies)?)$/i },
    { key: 'experience', regex: /^(?:work\s+|professional\s+)?(?:experience|employment(?:\s+history)?|career\s+history|work\s+history)$/i },
    { key: 'education', regex: /^(?:education|academic(?:\s+background)?|qualifications)$/i },
    { key: 'projects', regex: /^(?:key\s+|personal\s+|academic\s+|selected\s+)?projects$/i },
    { key: 'certifications', regex: /^(?:certifications?|certificates?|licenses?(?:\s*&\s*certifications?)?|awards?(?:\s*&\s*honors?)?)$/i },
    { key: 'languages', regex: /^languages?$/i },
];

const DATE_RANGE_REGEX =
    /(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\b(?:19|20)\d{2}\b)\s*(?:-|–|—|to)\s*(?:present|current|now|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\b(?:19|20)\d{2}\b)/i;

function createEmptyProfile() {
    return {
        fullName: '',
        headline: '',
        email: '',
        phone: '',
        location: '',
        links: '',
        summary: '',
        skills: '',
        experience: [],
        education: [],
        projects: '',
        certifications: '',
        languages: '',
        additionalContext: '',
        sourceFileName: '',
    };
}

function cloneProfile(profile) {
    const base = createEmptyProfile();
    if (!profile) return base;
    return {
        ...base,
        ...profile,
        experience: Array.isArray(profile.experience) ? profile.experience.map(item => ({ ...item })) : [],
        education: Array.isArray(profile.education) ? profile.education.map(item => ({ ...item })) : [],
    };
}

function detectSectionKey(line) {
    const cleaned = line.replace(/[:\-–—_]+$/g, '').trim();
    if (!cleaned || cleaned.length > 48) return null;
    for (const pattern of SECTION_PATTERNS) {
        if (pattern.regex.test(cleaned)) {
            return pattern.key;
        }
    }
    return null;
}

function parseSkills(lines) {
    const raw = lines
        .join(', ')
        .replace(/^[•●▪◦\-*]\s*/gm, '')
        .replace(/[|•●▪◦·]/g, ',');
    const seen = new Set();
    const result = [];
    for (const token of raw.split(/[,;\n]/)) {
        const cleaned = token
            .replace(/^[\w\s/&+-]+:\s*/, match => (match.length < 28 ? '' : match))
            .trim();
        if (!cleaned || cleaned.length > 48) continue;
        const norm = cleaned.toLowerCase();
        if (!seen.has(norm)) {
            seen.add(norm);
            result.push(cleaned);
        }
    }
    return result.join(', ');
}

function parseExperience(lines) {
    if (!lines.length) return [];
    const entries = [];
    let current = null;

    const pushCurrent = () => {
        if (current && (current.role || current.company || current.highlights)) {
            entries.push({
                role: current.role.trim(),
                company: current.company.trim(),
                duration: current.duration.trim(),
                highlights: current.highlights.trim(),
            });
        }
        current = null;
    };

    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;

        const isBullet = /^[•●▪◦\-*]\s+/.test(line);
        const dateMatch = line.match(DATE_RANGE_REGEX);

        if (!isBullet && dateMatch) {
            pushCurrent();
            const duration = dateMatch[0].trim();
            const withoutDate = line.replace(dateMatch[0], '').replace(/^[\s,|·\-–—]+|[\s,|·\-–—]+$/g, '').trim();
            let role = withoutDate;
            let company = '';

            if (withoutDate.includes(' at ')) {
                const parts = withoutDate.split(/\s+at\s+/i);
                role = parts[0] || '';
                company = parts.slice(1).join(' at ');
            } else if (/[|@]/.test(withoutDate)) {
                const parts = withoutDate.split(/\s*[|@]\s*/);
                role = parts[0] || '';
                company = parts.slice(1).join(' · ');
            } else if (/\s[–—-]\s/.test(withoutDate)) {
                const parts = withoutDate.split(/\s+[–—-]\s+/);
                role = parts[0] || '';
                company = parts.slice(1).join(' - ');
            }

            current = { role, company, duration, highlights: '' };
            continue;
        }

        if (!current) {
            if (!isBullet && line.length < 90) {
                const parts = line.split(/\s*(?:\||@|—|–|\sat\s)\s*/i);
                current = {
                    role: parts[0] || line,
                    company: parts.slice(1).join(' · '),
                    duration: '',
                    highlights: '',
                };
            } else {
                current = { role: '', company: '', duration: '', highlights: line.replace(/^[•●▪◦\-*]\s*/, '• ') };
            }
            continue;
        }

        if (!isBullet && !current.company && !current.highlights && line.length < 80) {
            current.company = line;
        } else {
            const formattedLine = isBullet ? line.replace(/^[•●▪◦\-*]\s*/, '• ') : line;
            current.highlights = current.highlights ? `${current.highlights}\n${formattedLine}` : formattedLine;
        }
    }

    pushCurrent();
    return entries;
}

function parseEducation(lines) {
    if (!lines.length) return [];
    const entries = [];
    let current = null;

    const degreeRegex = /\b(ph\.?d|doctorate|master|m\.?tech|m\.?s\.?|m\.?sc|m\.?b\.?a|bachelor|b\.?tech|b\.?e\.?|b\.?s\.?|b\.?sc|b\.?com|b\.?a\.?|associate|diploma|high\s+school|secondary)\b/i;
    const yearRegex = /\b(?:19|20)\d{2}(?:\s*(?:-|–|—|to)\s*(?:present|current|(?:19|20)\d{2}))?\b/i;

    const pushCurrent = () => {
        if (current && (current.degree || current.institution || current.year)) {
            entries.push({
                degree: current.degree.trim(),
                institution: current.institution.trim(),
                year: current.year.trim(),
            });
        }
        current = null;
    };

    for (const rawLine of lines) {
        const line = rawLine.replace(/^[•●▪◦\-*]\s*/, '').trim();
        if (!line) continue;

        const yearMatch = line.match(yearRegex);
        const hasDegree = degreeRegex.test(line);

        if (hasDegree || (yearMatch && !current)) {
            if (current && (current.degree || hasDegree)) {
                pushCurrent();
            }
            const year = yearMatch ? yearMatch[0].trim() : '';
            const cleanLine = yearMatch ? line.replace(yearMatch[0], '').replace(/^[\s,|·\-–—]+|[\s,|·\-–—]+$/g, '').trim() : line;
            const parts = cleanLine.split(/\s*(?:\||—|–|,|\sat\s|\sfrom\s)\s*/i);
            current = {
                degree: parts[0] || cleanLine,
                institution: parts.slice(1).join(', '),
                year,
            };
        } else if (current) {
            if (!current.year && yearMatch) {
                current.year = yearMatch[0].trim();
            }
            const cleanInst = yearMatch ? line.replace(yearMatch[0], '').replace(/^[\s,|·\-–—]+|[\s,|·\-–—]+$/g, '').trim() : line;
            if (cleanInst && !current.institution) {
                current.institution = cleanInst;
            }
        } else {
            current = { degree: line, institution: '', year: '' };
        }
    }

    pushCurrent();
    return entries;
}

function analyzeResumeText(rawText, sourceFileName = '') {
    const profile = createEmptyProfile();
    profile.sourceFileName = sourceFileName;

    const normalized = (rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const allLines = normalized
        .split('\n')
        .map(line => line.replace(/\s+/g, ' ').trim())
        .filter(Boolean);

    if (!allLines.length) return profile;

    // Extract contact details across the header / document
    const headerSlice = allLines.slice(0, 12).join('\n');
    const emailMatch = normalized.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    if (emailMatch) profile.email = emailMatch[0];

    const phoneMatch = headerSlice.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4}/);
    if (phoneMatch && phoneMatch[0].replace(/\D/g, '').length >= 10) {
        profile.phone = phoneMatch[0].trim();
    }

    const linkMatches = normalized.match(/(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com\/in\/[^\s|,;]+|github\.com\/[^\s|,;]+|[a-zA-Z0-9-]+\.(?:dev|io|me|com|org|net)\/[^\s|,;]*)/gi);
    if (linkMatches) {
        const uniqueLinks = Array.from(new Set(linkMatches.map(l => l.replace(/[.,;)]+$/, ''))))
            .filter(l => !l.includes('@'))
            .slice(0, 4);
        profile.links = uniqueLinks.join(' · ');
    }

    // Split lines into header lines and named sections
    const sections = {
        header: [],
        summary: [],
        skills: [],
        experience: [],
        education: [],
        projects: [],
        certifications: [],
        languages: [],
    };

    let currentSection = 'header';
    for (const line of allLines) {
        const inlineMatch = line.match(/^([A-Za-z &/]+):\s+(.+)$/);
        if (inlineMatch) {
            const inlineKey = detectSectionKey(inlineMatch[1]);
            if (inlineKey) {
                currentSection = inlineKey;
                sections[currentSection].push(inlineMatch[2].trim());
                continue;
            }
        }

        const sectionKey = detectSectionKey(line);
        if (sectionKey) {
            currentSection = sectionKey;
            continue;
        }
        sections[currentSection].push(line);
    }

    // Parse header lines for name, headline, location
    for (const line of sections.header) {
        const stripped = line
            .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '')
            .replace(/(?:https?:\/\/\S+|(?:linkedin|github)\.com\/\S+)/gi, '')
            .replace(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4}/g, '')
            .replace(/^[|•·,\-\s]+|[|•·,\-\s]+$/g, '')
            .trim();

        if (!stripped) continue;

        if (!profile.fullName && stripped.split(/\s+/).length <= 5 && !/\d/.test(stripped)) {
            profile.fullName = stripped;
            continue;
        }

        if (!profile.location && /\b(?:india|usa|uk|canada|germany|remote|bangalore|bengaluru|mumbai|delhi|pune|hyderabad|chennai|noida|gurgaon|san francisco|new york|london)\b/i.test(stripped)) {
            profile.location = stripped;
            continue;
        }

        if (!profile.headline && stripped.length <= 90) {
            profile.headline = stripped;
            continue;
        }

        if (!profile.location && stripped.length <= 45 && /,/.test(stripped)) {
            profile.location = stripped;
        }
    }

    if (sections.summary.length) {
        profile.summary = sections.summary.join(' ');
    } else if (sections.header.length > 3) {
        const leftovers = sections.header.filter(
            l =>
                l !== profile.fullName &&
                l !== profile.headline &&
                l !== profile.location &&
                !l.includes('@') &&
                l.length > 40
        );
        if (leftovers.length) {
            profile.summary = leftovers.join(' ');
        }
    }

    if (sections.skills.length) profile.skills = parseSkills(sections.skills);
    if (sections.experience.length) profile.experience = parseExperience(sections.experience);
    if (sections.education.length) profile.education = parseEducation(sections.education);
    if (sections.projects.length) profile.projects = sections.projects.join('\n');
    if (sections.certifications.length) profile.certifications = sections.certifications.join('\n');
    if (sections.languages.length) profile.languages = parseSkills(sections.languages);

    return profile;
}

function formatProfileForAI(profile) {
    const lines = [];
    if (profile.fullName) lines.push(`Name: ${profile.fullName}`);
    if (profile.headline) lines.push(`Role / Headline: ${profile.headline}`);
    const contact = [profile.email, profile.phone, profile.location, profile.links].filter(Boolean);
    if (contact.length) lines.push(`Contact: ${contact.join(' | ')}`);
    if (profile.summary) lines.push(`\nSummary:\n${profile.summary}`);
    if (profile.skills) lines.push(`\nCore Skills:\n${profile.skills}`);

    if (profile.experience?.length) {
        lines.push('\nWork Experience:');
        for (const exp of profile.experience) {
            const title = [exp.role, exp.company].filter(Boolean).join(' at ');
            const header = [title, exp.duration].filter(Boolean).join(' — ');
            if (header) lines.push(`- ${header}`);
            if (exp.highlights) lines.push(exp.highlights);
        }
    }

    if (profile.education?.length) {
        lines.push('\nEducation:');
        for (const edu of profile.education) {
            const eduLine = [edu.degree, edu.institution, edu.year].filter(Boolean).join(' — ');
            if (eduLine) lines.push(`- ${eduLine}`);
        }
    }

    if (profile.projects) lines.push(`\nProjects:\n${profile.projects}`);
    if (profile.certifications) lines.push(`\nCertifications:\n${profile.certifications}`);
    if (profile.languages) lines.push(`\nLanguages:\n${profile.languages}`);
    if (profile.additionalContext) lines.push(`\nAdditional Instructions:\n${profile.additionalContext}`);

    return lines.join('\n').trim();
}

export class AICustomizeView extends LitElement {
    static styles = [
        unifiedPageStyles,
        css`
            .header-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: var(--space-md);
                flex-wrap: wrap;
            }

            .header-actions {
                display: flex;
                align-items: center;
                gap: var(--space-sm);
                flex-wrap: wrap;
            }

            .btn {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                padding: 8px 14px;
                border-radius: var(--radius-sm);
                border: 1px solid var(--border);
                background: var(--bg-elevated);
                color: var(--text-primary);
                font-size: var(--font-size-xs);
                font-weight: var(--font-weight-medium);
                cursor: pointer;
                transition:
                    background var(--transition),
                    border-color var(--transition),
                    color var(--transition);
            }

            .btn:hover:not(:disabled) {
                background: var(--bg-hover);
                border-color: var(--border-strong);
            }

            .btn:disabled {
                opacity: 0.55;
                cursor: not-allowed;
            }

            .btn.primary {
                background: var(--btn-primary-bg, var(--accent));
                border-color: var(--btn-primary-bg, var(--accent));
                color: var(--btn-primary-text, #000000);
            }

            .btn.primary:hover:not(:disabled) {
                background: var(--btn-primary-hover, var(--accent-hover));
                border-color: var(--btn-primary-hover, var(--accent-hover));
            }

            .btn.danger {
                color: var(--danger);
                border-color: rgba(239, 68, 68, 0.3);
                background: rgba(239, 68, 68, 0.08);
            }

            .btn.danger:hover:not(:disabled) {
                background: rgba(239, 68, 68, 0.16);
                border-color: rgba(239, 68, 68, 0.5);
            }

            .btn.ghost {
                background: transparent;
                color: var(--text-secondary);
            }

            .btn svg {
                width: 14px;
                height: 14px;
                pointer-events: none;
            }

            /* ── Upload Dropzone ── */

            .upload-card {
                display: flex;
                flex-direction: column;
                gap: var(--space-md);
            }

            .dropzone {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                text-align: center;
                gap: 10px;
                min-height: 240px;
                padding: var(--space-xl) var(--space-lg);
                border: 1.5px dashed var(--border-strong);
                border-radius: var(--radius-lg);
                background: var(--bg-surface);
                cursor: pointer;
                transition:
                    border-color var(--transition),
                    background var(--transition);
            }

            .dropzone:hover,
            .dropzone.dragging {
                border-color: var(--accent);
                background: rgba(59, 130, 246, 0.06);
            }

            .dropzone-icon {
                width: 44px;
                height: 44px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                background: var(--bg-elevated);
                border: 1px solid var(--border);
                color: var(--accent);
            }

            .dropzone-icon svg {
                width: 20px;
                height: 20px;
            }

            .dropzone-title {
                font-size: var(--font-size-base);
                font-weight: var(--font-weight-semibold);
                color: var(--text-primary);
            }

            .dropzone-or {
                font-size: var(--font-size-xs);
                color: var(--text-muted);
                text-transform: uppercase;
                letter-spacing: 0.08em;
            }

            .dropzone-hint {
                font-size: var(--font-size-xs);
                color: var(--text-muted);
            }

            .upload-footer {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: var(--space-md);
                flex-wrap: wrap;
            }

            .status-banner {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: var(--space-md);
                padding: 10px 14px;
                border-radius: var(--radius-md);
                border: 1px solid rgba(59, 130, 246, 0.35);
                background: rgba(59, 130, 246, 0.08);
                color: var(--text-primary);
                font-size: var(--font-size-xs);
            }

            .status-banner.error {
                border-color: rgba(239, 68, 68, 0.4);
                background: rgba(239, 68, 68, 0.1);
                color: var(--danger);
            }

            /* ── Edit Mode ── */

            .edit-grid {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: var(--space-md);
            }

            .field {
                display: flex;
                flex-direction: column;
                gap: 6px;
            }

            .field.full {
                grid-column: 1 / -1;
            }

            .field label {
                font-size: var(--font-size-xs);
                font-weight: var(--font-weight-medium);
                color: var(--text-secondary);
            }

            .field .control {
                width: 100%;
            }

            .field textarea.control {
                min-height: 84px;
                resize: vertical;
            }

            .subcard {
                border: 1px solid var(--border);
                border-radius: var(--radius-md);
                background: var(--bg-elevated);
                padding: var(--space-md);
                display: flex;
                flex-direction: column;
                gap: var(--space-sm);
            }

            .subcard-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: var(--space-sm);
            }

            .subcard-title {
                font-size: var(--font-size-xs);
                font-weight: var(--font-weight-semibold);
                color: var(--text-secondary);
            }

            .section-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: var(--space-sm);
                margin-bottom: var(--space-sm);
            }

            /* ── View Mode (Professional Profile) ── */

            .profile-hero {
                display: flex;
                align-items: flex-start;
                justify-content: space-between;
                gap: var(--space-md);
                flex-wrap: wrap;
            }

            .profile-identity {
                display: flex;
                align-items: center;
                gap: var(--space-md);
                min-width: 0;
            }

            .avatar {
                width: 52px;
                height: 52px;
                border-radius: 50%;
                background: rgba(59, 130, 246, 0.16);
                border: 1px solid rgba(59, 130, 246, 0.35);
                color: var(--accent);
                font-size: var(--font-size-lg);
                font-weight: var(--font-weight-semibold);
                display: flex;
                align-items: center;
                justify-content: center;
                flex-shrink: 0;
            }

            .profile-name {
                font-size: var(--font-size-lg);
                font-weight: var(--font-weight-semibold);
                color: var(--text-primary);
            }

            .profile-headline {
                font-size: var(--font-size-sm);
                color: var(--text-secondary);
                margin-top: 2px;
            }

            .profile-meta {
                display: flex;
                flex-wrap: wrap;
                gap: 8px 14px;
                margin-top: 8px;
                font-size: var(--font-size-xs);
                color: var(--text-muted);
            }

            .skills-wrap {
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
            }

            .skill-chip {
                padding: 4px 10px;
                border-radius: 999px;
                border: 1px solid var(--border);
                background: var(--bg-elevated);
                color: var(--text-primary);
                font-size: var(--font-size-xs);
            }

            .timeline-list {
                display: flex;
                flex-direction: column;
                gap: var(--space-md);
            }

            .timeline-item {
                padding-left: 12px;
                border-left: 2px solid var(--border-strong);
                display: flex;
                flex-direction: column;
                gap: 4px;
            }

            .timeline-role {
                font-size: var(--font-size-sm);
                font-weight: var(--font-weight-semibold);
                color: var(--text-primary);
            }

            .timeline-meta {
                font-size: var(--font-size-xs);
                color: var(--text-muted);
            }

            .body-text {
                font-size: var(--font-size-sm);
                color: var(--text-secondary);
                line-height: 1.55;
                white-space: pre-wrap;
                user-select: text;
                cursor: text;
            }

            @media (max-width: 640px) {
                .edit-grid {
                    grid-template-columns: 1fr;
                }
            }
        `,
    ];

    static properties = {
        selectedProfile: { type: String },
        onProfileChange: { type: Function },
        _mode: { state: true },
        _savedProfile: { state: true },
        _draftProfile: { state: true },
        _isDragging: { state: true },
        _isAnalyzing: { state: true },
        _errorMessage: { state: true },
        _bannerMessage: { state: true },
        _existingCustomPrompt: { state: true },
    };

    constructor() {
        super();
        this.selectedProfile = 'interview';
        this.onProfileChange = () => {};
        this._mode = 'upload';
        this._savedProfile = null;
        this._draftProfile = createEmptyProfile();
        this._isDragging = false;
        this._isAnalyzing = false;
        this._errorMessage = '';
        this._bannerMessage = '';
        this._existingCustomPrompt = '';
        this._loadFromStorage();
    }

    async _loadFromStorage() {
        try {
            const prefs = await curleon.storage.getPreferences();
            this._existingCustomPrompt = prefs.customPrompt || '';
            if (prefs.userProfile && this._hasProfileContent(prefs.userProfile)) {
                this._savedProfile = cloneProfile(prefs.userProfile);
                this._draftProfile = cloneProfile(prefs.userProfile);
                this._mode = 'view';
            } else {
                this._mode = 'upload';
            }
            this.requestUpdate();
        } catch (error) {
            console.error('Error loading profile:', error);
        }
    }

    _hasProfileContent(profile) {
        if (!profile) return false;
        return Boolean(
            profile.fullName ||
                profile.headline ||
                profile.email ||
                profile.summary ||
                profile.skills ||
                profile.experience?.length ||
                profile.education?.length ||
                profile.projects ||
                profile.additionalContext
        );
    }

    _handleProfileChange(e) {
        this.onProfileChange(e.target.value);
    }

    _handleDragOver(e) {
        e.preventDefault();
        this._isDragging = true;
    }

    _handleDragLeave(e) {
        e.preventDefault();
        this._isDragging = false;
    }

    _handleDrop(e) {
        e.preventDefault();
        this._isDragging = false;
        const file = e.dataTransfer?.files?.[0];
        this._processResumeFile(file);
    }

    _handleFileSelect(e) {
        const file = e.target?.files?.[0];
        this._processResumeFile(file);
        e.target.value = '';
    }

    async _processResumeFile(file) {
        if (!file) return;
        this._errorMessage = '';
        this._bannerMessage = '';

        const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf' || file.type === 'application/x-pdf';
        const isText = /\.(txt|md)$/i.test(file.name) || file.type.startsWith('text/');

        if (!isPdf && !isText) {
            this._errorMessage = 'Please upload a PDF, TXT, or MD resume file.';
            return;
        }

        if (file.size > MAX_RESUME_FILE_SIZE) {
            this._errorMessage = 'Resume file must be 10 MB or smaller.';
            return;
        }

        this._isAnalyzing = true;
        try {
            let extractedText = '';
            if (isPdf) {
                if (!window.require) {
                    throw new Error('PDF analysis is only available in the desktop app.');
                }
                const { ipcRenderer } = window.require('electron');
                const fileData = new Uint8Array(await file.arrayBuffer());
                const result = await ipcRenderer.invoke('resume:extract-pdf', fileData);
                if (!result.success) {
                    throw new Error(result.error || 'Could not extract text from PDF.');
                }
                extractedText = result.text;
            } else {
                extractedText = await file.text();
            }

            const analyzed = analyzeResumeText(extractedText, file.name);
            this._draftProfile = analyzed;
            this._mode = 'edit';
            this._bannerMessage = 'Resume analyzed. Please review every field below, edit any wrong details, and click Save Profile.';
        } catch (error) {
            console.error('Error analyzing resume:', error);
            this._errorMessage = error.message || 'Could not analyze resume.';
        } finally {
            this._isAnalyzing = false;
        }
    }

    _analyzeExistingContext() {
        if (!this._existingCustomPrompt.trim()) return;
        const analyzed = analyzeResumeText(this._existingCustomPrompt, 'Saved Context');
        if (!this._hasProfileContent(analyzed)) {
            analyzed.additionalContext = this._existingCustomPrompt.trim();
        }
        this._draftProfile = analyzed;
        this._mode = 'edit';
        this._bannerMessage = 'Existing context imported. Review and edit fields before saving.';
    }

    _startManualEdit() {
        this._errorMessage = '';
        this._bannerMessage = 'Fill in your profile details and click Save Profile.';
        this._draftProfile = this._savedProfile ? cloneProfile(this._savedProfile) : createEmptyProfile();
        this._mode = 'edit';
    }

    _enterEditMode() {
        this._errorMessage = '';
        this._bannerMessage = '';
        this._draftProfile = cloneProfile(this._savedProfile);
        this._mode = 'edit';
    }

    _cancelEdit() {
        this._errorMessage = '';
        this._bannerMessage = '';
        if (this._savedProfile) {
            this._draftProfile = cloneProfile(this._savedProfile);
            this._mode = 'view';
        } else {
            this._draftProfile = createEmptyProfile();
            this._mode = 'upload';
        }
    }

    _updateField(field, value) {
        this._draftProfile = { ...this._draftProfile, [field]: value };
    }

    _addExperience() {
        this._draftProfile = {
            ...this._draftProfile,
            experience: [...this._draftProfile.experience, { role: '', company: '', duration: '', highlights: '' }],
        };
    }

    _updateExperience(index, key, value) {
        const updated = this._draftProfile.experience.map((item, i) => (i === index ? { ...item, [key]: value } : item));
        this._draftProfile = { ...this._draftProfile, experience: updated };
    }

    _removeExperience(index) {
        this._draftProfile = {
            ...this._draftProfile,
            experience: this._draftProfile.experience.filter((_, i) => i !== index),
        };
    }

    _addEducation() {
        this._draftProfile = {
            ...this._draftProfile,
            education: [...this._draftProfile.education, { degree: '', institution: '', year: '' }],
        };
    }

    _updateEducation(index, key, value) {
        const updated = this._draftProfile.education.map((item, i) => (i === index ? { ...item, [key]: value } : item));
        this._draftProfile = { ...this._draftProfile, education: updated };
    }

    _removeEducation(index) {
        this._draftProfile = {
            ...this._draftProfile,
            education: this._draftProfile.education.filter((_, i) => i !== index),
        };
    }

    async _saveProfile() {
        const cleaned = cloneProfile(this._draftProfile);
        cleaned.experience = cleaned.experience.filter(e => e.role.trim() || e.company.trim() || e.highlights.trim());
        cleaned.education = cleaned.education.filter(e => e.degree.trim() || e.institution.trim() || e.year.trim());

        const formattedPrompt = formatProfileForAI(cleaned);
        await curleon.storage.updatePreference('userProfile', cleaned);
        await curleon.storage.updatePreference('customPrompt', formattedPrompt);

        this._savedProfile = cleaned;
        this._draftProfile = cloneProfile(cleaned);
        this._existingCustomPrompt = formattedPrompt;
        this._bannerMessage = '';
        this._errorMessage = '';
        this._mode = 'view';
    }

    async _clearProfile() {
        await curleon.storage.updatePreference('userProfile', null);
        await curleon.storage.updatePreference('customPrompt', '');
        this._savedProfile = null;
        this._draftProfile = createEmptyProfile();
        this._existingCustomPrompt = '';
        this._bannerMessage = '';
        this._errorMessage = '';
        this._mode = 'upload';
    }

    _getInitials(name) {
        if (!name) return 'P';
        const parts = name.trim().split(/\s+/);
        if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
        return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
    }

    _renderSessionTypeSelector() {
        const profiles = [
            { value: 'interview', label: 'Job Interview' },
            { value: 'sales', label: 'Sales Call' },
            { value: 'meeting', label: 'Business Meeting' },
            { value: 'presentation', label: 'Presentation' },
            { value: 'negotiation', label: 'Negotiation' },
            { value: 'exam', label: 'Exam Assistant' },
        ];

        return html`
            <select class="control" .value=${this.selectedProfile} @change=${this._handleProfileChange} aria-label="Session mode">
                ${profiles.map(p => html`<option value=${p.value}>${p.label}</option>`)}
            </select>
        `;
    }

    _renderUploadView() {
        return html`
            <div class="header-row">
                <div>
                    <div class="page-title">Profile</div>
                    <div class="page-subtitle">Upload your resume to build and edit your professional profile</div>
                </div>
                ${this._savedProfile
                    ? html`<button class="btn" @click=${() => { this._mode = 'view'; }}>Back to Profile</button>`
                    : ''}
            </div>

            ${this._errorMessage ? html`<div class="status-banner error" role="alert">${this._errorMessage}</div>` : ''}

            <div class="upload-card">
                <input
                    class="resume-input"
                    type="file"
                    accept="application/pdf,.pdf,.txt,.md,text/plain,text/markdown"
                    @change=${this._handleFileSelect}
                    hidden
                />
                <div
                    class="dropzone ${this._isDragging ? 'dragging' : ''}"
                    role="button"
                    tabindex="0"
                    @click=${() => !this._isAnalyzing && this.shadowRoot.querySelector('.resume-input').click()}
                    @keydown=${e => {
                        if ((e.key === 'Enter' || e.key === ' ') && !this._isAnalyzing) {
                            e.preventDefault();
                            this.shadowRoot.querySelector('.resume-input').click();
                        }
                    }}
                    @dragover=${this._handleDragOver}
                    @dragleave=${this._handleDragLeave}
                    @drop=${this._handleDrop}
                >
                    <div class="dropzone-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M12 16V4m0 0L7 9m5-5 5 5" />
                            <path d="M20 16.5v2A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5v-2" />
                        </svg>
                    </div>
                    <div class="dropzone-title">${this._isAnalyzing ? 'Analyzing your resume...' : 'Drag & drop your resume here'}</div>
                    ${this._isAnalyzing
                        ? html`<div class="dropzone-hint">Extracting name, skills, experience, and education...</div>`
                        : html`
                              <div class="dropzone-or">or</div>
                              <button
                                  type="button"
                                  class="btn primary"
                                  @click=${e => {
                                      e.stopPropagation();
                                      this.shadowRoot.querySelector('.resume-input').click();
                                  }}
                              >
                                  Upload your resume
                              </button>
                              <div class="dropzone-hint">Supports PDF, TXT, or Markdown up to 10 MB · Opens in edit mode for review</div>
                          `}
                </div>

                <div class="upload-footer">
                    <button class="btn ghost" @click=${this._startManualEdit} ?disabled=${this._isAnalyzing}>Create profile manually</button>
                    ${this._existingCustomPrompt.trim() && !this._savedProfile
                        ? html`<button class="btn" @click=${this._analyzeExistingContext} ?disabled=${this._isAnalyzing}>Import existing saved context</button>`
                        : ''}
                </div>
            </div>
        `;
    }

    _renderEditView() {
        const p = this._draftProfile;

        return html`
            <div class="header-row">
                <div>
                    <div class="page-title">Edit Profile</div>
                    <div class="page-subtitle">Verify extracted details and save your professional profile</div>
                </div>
                <div class="header-actions">
                    <button class="btn" @click=${() => { this._mode = 'upload'; }}>Upload another resume</button>
                    <button class="btn" @click=${this._cancelEdit}>Cancel</button>
                    <button class="btn primary" @click=${this._saveProfile}>Save Profile</button>
                </div>
            </div>

            ${this._bannerMessage ? html`<div class="status-banner">${this._bannerMessage}</div>` : ''}

            <section class="surface">
                <div class="surface-title">Basic Information</div>
                <div class="surface-subtitle">Personal and contact details extracted from your resume</div>
                <div class="edit-grid">
                    <div class="field">
                        <label>Full Name</label>
                        <input class="control" type="text" placeholder="e.g. Aarav Sharma" .value=${p.fullName} @input=${e => this._updateField('fullName', e.target.value)} />
                    </div>
                    <div class="field">
                        <label>Professional Title / Headline</label>
                        <input class="control" type="text" placeholder="e.g. Senior Full-Stack Engineer" .value=${p.headline} @input=${e => this._updateField('headline', e.target.value)} />
                    </div>
                    <div class="field">
                        <label>Email</label>
                        <input class="control" type="email" placeholder="name@example.com" .value=${p.email} @input=${e => this._updateField('email', e.target.value)} />
                    </div>
                    <div class="field">
                        <label>Phone</label>
                        <input class="control" type="text" placeholder="+91 98765 43210" .value=${p.phone} @input=${e => this._updateField('phone', e.target.value)} />
                    </div>
                    <div class="field">
                        <label>Location</label>
                        <input class="control" type="text" placeholder="City, Country" .value=${p.location} @input=${e => this._updateField('location', e.target.value)} />
                    </div>
                    <div class="field">
                        <label>Links (LinkedIn / GitHub / Portfolio)</label>
                        <input class="control" type="text" placeholder="linkedin.com/in/..." .value=${p.links} @input=${e => this._updateField('links', e.target.value)} />
                    </div>
                    <div class="field full">
                        <label>Professional Summary</label>
                        <textarea class="control" placeholder="Brief overview of your experience and strengths..." .value=${p.summary} @input=${e => this._updateField('summary', e.target.value)}></textarea>
                    </div>
                    <div class="field full">
                        <label>Core Skills (comma-separated)</label>
                        <input class="control" type="text" placeholder="React, TypeScript, Node.js, Python..." .value=${p.skills} @input=${e => this._updateField('skills', e.target.value)} />
                    </div>
                </div>
            </section>

            <section class="surface">
                <div class="section-header">
                    <div>
                        <div class="surface-title">Work Experience</div>
                        <div class="surface-subtitle" style="margin-bottom:0;">Roles, companies, durations, and key highlights</div>
                    </div>
                    <button class="btn" @click=${this._addExperience}>+ Add Experience</button>
                </div>
                <div class="form-grid">
                    ${p.experience.length === 0
                        ? html`<div class="form-help">No experience entries yet. Click "+ Add Experience" to add one.</div>`
                        : p.experience.map(
                              (exp, idx) => html`
                                  <div class="subcard">
                                      <div class="subcard-header">
                                          <span class="subcard-title">Experience #${idx + 1}</span>
                                          <button class="btn danger" @click=${() => this._removeExperience(idx)}>Remove</button>
                                      </div>
                                      <div class="edit-grid">
                                          <div class="field">
                                              <label>Role / Job Title</label>
                                              <input class="control" type="text" .value=${exp.role} @input=${e => this._updateExperience(idx, 'role', e.target.value)} />
                                          </div>
                                          <div class="field">
                                              <label>Company</label>
                                              <input class="control" type="text" .value=${exp.company} @input=${e => this._updateExperience(idx, 'company', e.target.value)} />
                                          </div>
                                          <div class="field full">
                                              <label>Duration</label>
                                              <input class="control" type="text" placeholder="e.g. Jan 2022 - Present" .value=${exp.duration} @input=${e => this._updateExperience(idx, 'duration', e.target.value)} />
                                          </div>
                                          <div class="field full">
                                              <label>Highlights / Responsibilities</label>
                                              <textarea class="control" .value=${exp.highlights} @input=${e => this._updateExperience(idx, 'highlights', e.target.value)}></textarea>
                                          </div>
                                      </div>
                                  </div>
                              `
                          )}
                </div>
            </section>

            <section class="surface">
                <div class="section-header">
                    <div>
                        <div class="surface-title">Education</div>
                        <div class="surface-subtitle" style="margin-bottom:0;">Degrees, institutions, and graduation years</div>
                    </div>
                    <button class="btn" @click=${this._addEducation}>+ Add Education</button>
                </div>
                <div class="form-grid">
                    ${p.education.length === 0
                        ? html`<div class="form-help">No education entries yet. Click "+ Add Education" to add one.</div>`
                        : p.education.map(
                              (edu, idx) => html`
                                  <div class="subcard">
                                      <div class="subcard-header">
                                          <span class="subcard-title">Education #${idx + 1}</span>
                                          <button class="btn danger" @click=${() => this._removeEducation(idx)}>Remove</button>
                                      </div>
                                      <div class="edit-grid">
                                          <div class="field">
                                              <label>Degree / Course</label>
                                              <input class="control" type="text" .value=${edu.degree} @input=${e => this._updateEducation(idx, 'degree', e.target.value)} />
                                          </div>
                                          <div class="field">
                                              <label>Institution</label>
                                              <input class="control" type="text" .value=${edu.institution} @input=${e => this._updateEducation(idx, 'institution', e.target.value)} />
                                          </div>
                                          <div class="field full">
                                              <label>Year</label>
                                              <input class="control" type="text" placeholder="e.g. 2019 - 2023" .value=${edu.year} @input=${e => this._updateEducation(idx, 'year', e.target.value)} />
                                          </div>
                                      </div>
                                  </div>
                              `
                          )}
                </div>
            </section>

            <section class="surface">
                <div class="surface-title">Projects, Certifications & AI Context</div>
                <div class="edit-grid">
                    <div class="field full">
                        <label>Projects</label>
                        <textarea class="control" placeholder="Key projects and achievements..." .value=${p.projects} @input=${e => this._updateField('projects', e.target.value)}></textarea>
                    </div>
                    <div class="field">
                        <label>Certifications</label>
                        <textarea class="control" placeholder="Certifications or awards..." .value=${p.certifications} @input=${e => this._updateField('certifications', e.target.value)}></textarea>
                    </div>
                    <div class="field">
                        <label>Languages</label>
                        <input class="control" type="text" placeholder="English, Hindi..." .value=${p.languages} @input=${e => this._updateField('languages', e.target.value)} />
                    </div>
                    <div class="field">
                        <label>Default Session Mode</label>
                        ${this._renderSessionTypeSelector()}
                    </div>
                    <div class="field full">
                        <label>Additional AI Notes</label>
                        <textarea class="control" placeholder="Target role, company, or extra instructions for the AI..." .value=${p.additionalContext} @input=${e => this._updateField('additionalContext', e.target.value)}></textarea>
                    </div>
                </div>
            </section>

            <div class="header-actions" style="justify-content:flex-end;">
                <button class="btn" @click=${this._cancelEdit}>Cancel</button>
                <button class="btn primary" @click=${this._saveProfile}>Save Profile</button>
            </div>
        `;
    }

    _renderSavedProfileView() {
        const p = this._savedProfile;
        const skillList = (p.skills || '')
            .split(',')
            .map(s => s.trim())
            .filter(Boolean);

        return html`
            <div class="header-row">
                <div>
                    <div class="page-title">Profile</div>
                    <div class="page-subtitle">Your verified professional profile used during live AI sessions</div>
                </div>
                <div class="header-actions">
                    <button class="btn" @click=${() => { this._mode = 'upload'; }}>Upload New Resume</button>
                    <button class="btn primary" @click=${this._enterEditMode}>Edit Profile</button>
                    <button class="btn danger" @click=${this._clearProfile}>Clear</button>
                </div>
            </div>

            <section class="surface">
                <div class="profile-hero">
                    <div class="profile-identity">
                        <div class="avatar">${this._getInitials(p.fullName)}</div>
                        <div>
                            <div class="profile-name">${p.fullName || 'Your Profile'}</div>
                            ${p.headline ? html`<div class="profile-headline">${p.headline}</div>` : ''}
                            <div class="profile-meta">
                                ${p.location ? html`<span>${p.location}</span>` : ''}
                                ${p.email ? html`<span>${p.email}</span>` : ''}
                                ${p.phone ? html`<span>${p.phone}</span>` : ''}
                                ${p.links ? html`<span>${p.links}</span>` : ''}
                            </div>
                        </div>
                    </div>
                    <div class="form-group">
                        <span class="form-label" style="margin-right:8px;">Session Mode</span>
                        ${this._renderSessionTypeSelector()}
                    </div>
                </div>
                ${p.sourceFileName ? html`<div class="form-help" style="margin-top:12px;">Source resume: ${p.sourceFileName}</div>` : ''}
            </section>

            ${p.summary
                ? html`
                      <section class="surface">
                          <div class="surface-title">Summary</div>
                          <div class="body-text">${p.summary}</div>
                      </section>
                  `
                : ''}

            ${skillList.length
                ? html`
                      <section class="surface">
                          <div class="surface-title">Core Skills</div>
                          <div class="skills-wrap">
                              ${skillList.map(skill => html`<span class="skill-chip">${skill}</span>`)}
                          </div>
                      </section>
                  `
                : ''}

            ${p.experience?.length
                ? html`
                      <section class="surface">
                          <div class="surface-title">Work Experience</div>
                          <div class="timeline-list">
                              ${p.experience.map(
                                  exp => html`
                                      <div class="timeline-item">
                                          <div class="timeline-role">${[exp.role, exp.company].filter(Boolean).join(' · ') || 'Experience'}</div>
                                          ${exp.duration ? html`<div class="timeline-meta">${exp.duration}</div>` : ''}
                                          ${exp.highlights ? html`<div class="body-text">${exp.highlights}</div>` : ''}
                                      </div>
                                  `
                              )}
                          </div>
                      </section>
                  `
                : ''}

            ${p.education?.length
                ? html`
                      <section class="surface">
                          <div class="surface-title">Education</div>
                          <div class="timeline-list">
                              ${p.education.map(
                                  edu => html`
                                      <div class="timeline-item">
                                          <div class="timeline-role">${edu.degree || 'Education'}</div>
                                          <div class="timeline-meta">${[edu.institution, edu.year].filter(Boolean).join(' · ')}</div>
                                      </div>
                                  `
                              )}
                          </div>
                      </section>
                  `
                : ''}

            ${p.projects
                ? html`
                      <section class="surface">
                          <div class="surface-title">Projects</div>
                          <div class="body-text">${p.projects}</div>
                      </section>
                  `
                : ''}

            ${p.certifications || p.languages
                ? html`
                      <section class="surface">
                          <div class="surface-title">Certifications & Languages</div>
                          ${p.certifications ? html`<div class="body-text">${p.certifications}</div>` : ''}
                          ${p.languages ? html`<div class="body-text" style="margin-top:8px;">Languages: ${p.languages}</div>` : ''}
                      </section>
                  `
                : ''}

            ${p.additionalContext
                ? html`
                      <section class="surface">
                          <div class="surface-title">Additional AI Notes</div>
                          <div class="body-text">${p.additionalContext}</div>
                      </section>
                  `
                : ''}
        `;
    }

    render() {
        return html`
            <div class="unified-page">
                <div class="unified-wrap">
                    ${this._mode === 'upload' ? this._renderUploadView() : ''}
                    ${this._mode === 'edit' ? this._renderEditView() : ''}
                    ${this._mode === 'view' && this._savedProfile ? this._renderSavedProfileView() : ''}
                </div>
            </div>
        `;
    }
}

customElements.define('ai-customize-view', AICustomizeView);
