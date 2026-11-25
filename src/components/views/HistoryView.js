import { html, css, LitElement } from '../../assets/lit-core-2.7.4.min.js';
import { unifiedPageStyles } from './sharedPageStyles.js';

export class HistoryView extends LitElement {
    static styles = [
        unifiedPageStyles,
        css`
            .unified-page {
                overflow-y: hidden;
            }

            .unified-wrap {
                height: 100%;
            }

            .toolbar-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: var(--space-sm);
                flex-wrap: wrap;
            }

            .search-wrap {
                position: relative;
                flex: 1;
                min-width: 180px;
                max-width: 280px;
            }

            .search-icon {
                position: absolute;
                left: 10px;
                top: 50%;
                transform: translateY(-50%);
                width: 14px;
                height: 14px;
                color: var(--text-muted);
                pointer-events: none;
            }

            .search-wrap .control {
                padding-left: 30px;
            }

            .list-shell {
                border: 1px solid var(--border);
                border-radius: var(--radius-md);
                background: var(--bg-surface);
                overflow: hidden;
                flex: 1;
                display: flex;
                flex-direction: column;
                min-height: 0;
            }

            .sessions-list {
                overflow-y: auto;
                flex: 1;
            }

            .session-card {
                width: 100%;
                border: none;
                border-bottom: 1px solid var(--border);
                background: transparent;
                text-align: left;
                padding: var(--space-sm) var(--space-md);
                cursor: pointer;
                transition: background var(--transition);
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: var(--space-sm);
            }

            .session-card:hover {
                background: var(--bg-hover);
            }

            .session-card.selected {
                background: rgba(59, 130, 246, 0.08);
            }

            .session-row-left {
                display: flex;
                align-items: center;
                gap: 12px;
                min-width: 0;
                flex: 1;
            }

            .session-checkbox {
                width: 15px;
                height: 15px;
                margin: 0;
                flex-shrink: 0;
                accent-color: var(--accent);
                cursor: pointer;
                border-radius: 3px;
            }

            .session-left {
                display: flex;
                flex-direction: column;
                gap: 2px;
                min-width: 0;
            }

            .session-right {
                display: flex;
                align-items: center;
                gap: var(--space-sm);
                flex-shrink: 0;
            }

            .delete-row-btn {
                display: flex;
                align-items: center;
                justify-content: center;
                width: 28px;
                height: 28px;
                padding: 0;
                border: 1px solid transparent;
                border-radius: var(--radius-sm);
                background: transparent;
                color: var(--text-muted);
                cursor: pointer;
                opacity: 0;
                pointer-events: none;
                transition:
                    opacity var(--transition),
                    color var(--transition),
                    background var(--transition),
                    border-color var(--transition);
            }

            .session-card:hover .delete-row-btn,
            .session-card:focus-within .delete-row-btn,
            .session-card.selected .delete-row-btn {
                opacity: 1;
                pointer-events: auto;
            }

            .delete-row-btn:hover {
                color: var(--danger);
                background: rgba(239, 68, 68, 0.12);
                border-color: rgba(239, 68, 68, 0.28);
            }

            .delete-row-btn svg {
                width: 15px;
                height: 15px;
                pointer-events: none;
            }

            .selection-bar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: var(--space-sm);
                padding: 8px var(--space-md);
                border-bottom: 1px solid var(--border);
                background: var(--bg-elevated);
            }

            .select-all-label {
                display: inline-flex;
                align-items: center;
                gap: 10px;
                font-size: var(--font-size-xs);
                font-weight: var(--font-weight-medium);
                color: var(--text-primary);
                cursor: pointer;
            }

            .selection-count {
                color: var(--text-muted);
                font-weight: var(--font-weight-normal);
            }

            .toolbar-actions {
                display: flex;
                align-items: center;
                gap: 6px;
            }

            .action-btn {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 6px 10px;
                border-radius: var(--radius-sm);
                border: 1px solid var(--border);
                background: var(--bg-surface);
                color: var(--text-secondary);
                font-size: var(--font-size-xs);
                font-weight: var(--font-weight-medium);
                cursor: pointer;
                transition:
                    color var(--transition),
                    background var(--transition),
                    border-color var(--transition);
            }

            .action-btn:hover {
                color: var(--text-primary);
                background: var(--bg-hover);
            }

            .action-btn.danger {
                color: var(--danger);
                border-color: rgba(239, 68, 68, 0.3);
                background: rgba(239, 68, 68, 0.08);
            }

            .action-btn.danger:hover {
                background: rgba(239, 68, 68, 0.16);
                border-color: rgba(239, 68, 68, 0.5);
            }

            .action-btn svg {
                width: 13px;
                height: 13px;
                pointer-events: none;
            }

            .session-profile {
                color: var(--text-primary);
                font-size: var(--font-size-sm);
            }

            .session-date {
                color: var(--text-muted);
                font-size: var(--font-size-xs);
            }

            .session-badge {
                color: var(--text-secondary);
                font-size: var(--font-size-xs);
                background: var(--bg-elevated);
                border: 1px solid var(--border);
                border-radius: var(--radius-sm);
                padding: 2px 8px;
                white-space: nowrap;
            }

            .detail-top {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: var(--space-sm);
            }

            .detail-top-left {
                display: flex;
                align-items: center;
                gap: var(--space-sm);
                min-width: 0;
            }

            .back-btn {
                border: none;
                background: none;
                color: var(--text-muted);
                padding: 0;
                font-size: var(--font-size-sm);
                cursor: pointer;
                display: flex;
                align-items: center;
            }

            .back-btn svg {
                cursor: pointer;
            }

            .back-btn:hover {
                color: var(--text-primary);
            }

            .detail-info {
                color: var(--text-secondary);
                font-size: var(--font-size-sm);
            }

            .tab-row {
                display: flex;
                gap: 6px;
            }

            .tab-btn {
                border: 1px solid var(--border);
                border-radius: var(--radius-sm);
                background: transparent;
                color: var(--text-muted);
                padding: 6px 10px;
                cursor: pointer;
                font-size: var(--font-size-xs);
            }

            .tab-btn:hover {
                color: var(--text-secondary);
            }

            .tab-btn.active {
                color: var(--text-primary);
                border-color: var(--text-secondary);
            }

            .details-scroll {
                overflow-y: auto;
                flex: 1;
                min-height: 0;
                display: flex;
                flex-direction: column;
                gap: var(--space-sm);
                padding: var(--space-sm) 0;
            }

            .message-row {
                display: flex;
            }

            .message-row.user {
                justify-content: flex-end;
            }

            .message-row.ai,
            .message-row.screen {
                justify-content: flex-start;
            }

            .message {
                max-width: 75%;
                border-radius: 16px;
                padding: 8px 12px;
                word-break: break-word;
                user-select: text;
                cursor: text;
                font-size: var(--font-size-sm);
                line-height: 1.45;
            }

            .message-body {
                white-space: pre-wrap;
            }

            .message-meta {
                font-size: 10px;
                margin-top: 4px;
                opacity: 0.5;
            }

            .message-row.user .message {
                background: var(--accent);
                color: var(--bg-app);
                border-bottom-right-radius: 4px;
            }

            .message-row.user .message-meta {
                text-align: right;
            }

            .message-row.ai .message {
                background: var(--bg-elevated);
                color: var(--text-primary);
                border: 1px solid var(--border);
                border-bottom-left-radius: 4px;
            }

            .message-row.screen .message {
                background: var(--bg-elevated);
                color: var(--text-primary);
                border: 1px solid var(--border);
                border-bottom-left-radius: 4px;
            }

            .context-row {
                display: flex;
                align-items: flex-start;
                gap: var(--space-sm);
                padding: var(--space-sm);
                border: 1px solid var(--border);
                border-radius: var(--radius-sm);
                background: var(--bg-elevated);
            }

            .context-key {
                width: 84px;
                color: var(--text-muted);
                font-size: var(--font-size-xs);
                text-transform: uppercase;
                letter-spacing: 0.4px;
                flex-shrink: 0;
            }

            .context-value {
                color: var(--text-primary);
                font-size: var(--font-size-sm);
                line-height: 1.45;
                white-space: pre-wrap;
                word-break: break-word;
                user-select: text;
                cursor: text;
            }

            .empty {
                color: var(--text-muted);
                font-size: var(--font-size-sm);
                display: flex;
                align-items: center;
                justify-content: center;
                min-height: 120px;
                border: 1px dashed var(--border);
                border-radius: var(--radius-sm);
            }
        `,
    ];

    static properties = {
        sessions: { type: Array },
        selectedSession: { type: Object },
        selectedSessionId: { type: String },
        loading: { type: Boolean },
        activeTab: { type: String },
        searchQuery: { type: String },
        _selectedIds: { state: true },
        _confirmDeleteAll: { state: true },
    };

    constructor() {
        super();
        this.sessions = [];
        this.selectedSession = null;
        this.selectedSessionId = null;
        this.loading = true;
        this.activeTab = 'conversation';
        this.searchQuery = '';
        this._selectedIds = [];
        this._confirmDeleteAll = false;
        this.loadSessions();
    }

    async loadSessions() {
        try {
            this.loading = true;
            this.sessions = await curleon.storage.getAllSessions();
        } catch (error) {
            console.error('Error loading sessions:', error);
            this.sessions = [];
        } finally {
            this.loading = false;
            this.requestUpdate();
        }
    }

    async openSession(sessionId) {
        try {
            const session = await curleon.storage.getSession(sessionId);
            if (session) {
                this.selectedSession = session;
                this.selectedSessionId = sessionId;
                this.activeTab = 'conversation';
                this.requestUpdate();
            }
        } catch (error) {
            console.error('Error loading session:', error);
        }
    }

    closeSession() {
        this.selectedSession = null;
        this.selectedSessionId = null;
        this.activeTab = 'conversation';
    }

    handleSearchInput(e) {
        this.searchQuery = e.target.value;
    }

    _isSelected(sessionId) {
        return this._selectedIds.includes(sessionId);
    }

    _toggleSelect(sessionId, e) {
        e.stopPropagation();
        this._confirmDeleteAll = false;
        if (this._isSelected(sessionId)) {
            this._selectedIds = this._selectedIds.filter(id => id !== sessionId);
        } else {
            this._selectedIds = [...this._selectedIds, sessionId];
        }
    }

    _toggleSelectAll(filteredSessions) {
        const filteredIds = filteredSessions.map(s => s.sessionId);
        const allSelected = filteredIds.length > 0 && filteredIds.every(id => this._selectedIds.includes(id));
        if (allSelected) {
            this._selectedIds = this._selectedIds.filter(id => !filteredIds.includes(id));
        } else {
            this._selectedIds = Array.from(new Set([...this._selectedIds, ...filteredIds]));
        }
    }

    async _deleteSession(sessionId, e) {
        if (e) e.stopPropagation();
        try {
            await curleon.storage.deleteSession(sessionId);
            this.sessions = this.sessions.filter(s => s.sessionId !== sessionId);
            this._selectedIds = this._selectedIds.filter(id => id !== sessionId);
            if (this.selectedSessionId === sessionId) {
                this.closeSession();
            }
            this.requestUpdate();
        } catch (error) {
            console.error('Error deleting session:', error);
        }
    }

    async _deleteSelected() {
        const idsToDelete = [...this._selectedIds];
        if (!idsToDelete.length) return;
        try {
            if (idsToDelete.length === this.sessions.length) {
                await curleon.storage.deleteAllSessions();
                this.sessions = [];
            } else {
                await Promise.all(idsToDelete.map(id => curleon.storage.deleteSession(id)));
                const deletedSet = new Set(idsToDelete);
                this.sessions = this.sessions.filter(s => !deletedSet.has(s.sessionId));
            }
            this._selectedIds = [];
            this._confirmDeleteAll = false;
            this.requestUpdate();
        } catch (error) {
            console.error('Error deleting selected sessions:', error);
        }
    }

    async _deleteAllSessions() {
        try {
            await curleon.storage.deleteAllSessions();
            this.sessions = [];
            this._selectedIds = [];
            this._confirmDeleteAll = false;
            this.requestUpdate();
        } catch (error) {
            console.error('Error deleting all sessions:', error);
        }
    }

    _renderBinIcon() {
        return html`
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6" />
                <path d="M14 11v6" />
                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
            </svg>
        `;
    }

    formatDate(timestamp) {
        const date = new Date(timestamp);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    formatTime(timestamp) {
        const date = new Date(timestamp);
        return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    }

    formatTimestamp(timestamp) {
        const date = new Date(timestamp);
        return date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    }

    getProfileNames() {
        return {
            interview: 'Job Interview',
            sales: 'Sales Call',
            meeting: 'Business Meeting',
            presentation: 'Presentation',
            negotiation: 'Negotiation',
            exam: 'Exam Assistant',
        };
    }

    _getProfileLabel(session) {
        if (session.profile) {
            const names = this.getProfileNames();
            return names[session.profile] || session.profile;
        }
        return 'Session';
    }

    getSessionPreview(session) {
        const parts = [];
        if (session.messageCount > 0) parts.push(`${session.messageCount} messages`);
        if (session.screenAnalysisCount > 0) parts.push(`${session.screenAnalysisCount} screen`);
        if (session.profile) {
            const profileNames = this.getProfileNames();
            parts.push(profileNames[session.profile] || session.profile);
        }
        return parts.length > 0 ? parts.join(' · ') : 'Empty session';
    }

    getFilteredSessions() {
        if (!this.searchQuery.trim()) return this.sessions;
        const q = this.searchQuery.toLowerCase();
        return this.sessions.filter(session => {
            const preview = this.getSessionPreview(session).toLowerCase();
            const date = this.formatDate(session.createdAt).toLowerCase();
            return preview.includes(q) || date.includes(q);
        });
    }

    collectConversation(session) {
        const messages = [];
        const history = session.conversationHistory || [];
        history.forEach(turn => {
            if (turn.transcription) messages.push({ type: 'user', content: turn.transcription, timestamp: turn.timestamp });
            if (turn.ai_response) messages.push({ type: 'ai', content: turn.ai_response, timestamp: turn.timestamp });
        });
        return messages;
    }

    renderTabContent() {
        if (!this.selectedSession) return html`<div class="empty">Select a session.</div>`;

        if (this.activeTab === 'conversation') {
            const messages = this.collectConversation(this.selectedSession);
            if (!messages.length) return html`<div class="empty">No conversation data.</div>`;
            return messages.map(msg => html`
                <div class="message-row ${msg.type}">
                    <div class="message">
                        <div class="message-body">${msg.content}</div>
                        <div class="message-meta">${this.formatTime(msg.timestamp)}</div>
                    </div>
                </div>
            `);
        }

        if (this.activeTab === 'screen') {
            const screen = this.selectedSession.screenAnalysisHistory || [];
            if (!screen.length) return html`<div class="empty">No screen analysis data.</div>`;
            return screen.map(entry => html`
                <div class="message-row screen">
                    <div class="message">
                        <div class="message-body">${entry.response || ''}</div>
                        <div class="message-meta">${this.formatTime(entry.timestamp)}</div>
                    </div>
                </div>
            `);
        }

        const profile = this.selectedSession.profile;
        const prompt = this.selectedSession.customPrompt;
        if (!profile && !prompt) return html`<div class="empty">No context saved for this session.</div>`;

        return html`
            ${profile ? html`
                <div class="context-row">
                    <span class="context-key">Profile</span>
                    <span class="context-value">${this.getProfileNames()[profile] || profile}</span>
                </div>
            ` : ''}
            ${prompt ? html`
                <div class="context-row">
                    <span class="context-key">Prompt</span>
                    <span class="context-value">${prompt}</span>
                </div>
            ` : ''}
        `;
    }

    renderListView() {
        const filteredSessions = this.getFilteredSessions();
        const selectedCount = this._selectedIds.length;
        const allFilteredSelected =
            filteredSessions.length > 0 && filteredSessions.every(session => this._selectedIds.includes(session.sessionId));
        const someFilteredSelected =
            !allFilteredSelected && filteredSessions.some(session => this._selectedIds.includes(session.sessionId));

        return html`
            <div class="page-title">History</div>

            <div class="toolbar-row">
                <div class="search-wrap">
                    <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="11" cy="11" r="8"/>
                        <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                    </svg>
                    <input
                        class="control"
                        type="text"
                        placeholder="Search sessions..."
                        .value=${this.searchQuery}
                        @input=${this.handleSearchInput}
                    />
                </div>

                ${!this.loading && this.sessions.length > 0 && selectedCount === 0
                    ? html`
                          <div class="toolbar-actions">
                              ${this._confirmDeleteAll
                                  ? html`
                                        <button class="action-btn danger" @click=${this._deleteAllSessions}>
                                            ${this._renderBinIcon()} Confirm delete all
                                        </button>
                                        <button class="action-btn" @click=${() => { this._confirmDeleteAll = false; }}>
                                            Cancel
                                        </button>
                                    `
                                  : html`
                                        <button class="action-btn danger" @click=${() => { this._confirmDeleteAll = true; }}>
                                            ${this._renderBinIcon()} Delete all
                                        </button>
                                    `}
                          </div>
                      `
                    : ''}
            </div>

            <section class="list-shell">
                ${!this.loading && selectedCount > 0
                    ? html`
                          <div class="selection-bar">
                              <label class="select-all-label">
                                  <input
                                      type="checkbox"
                                      class="session-checkbox"
                                      .checked=${allFilteredSelected}
                                      .indeterminate=${someFilteredSelected}
                                      @change=${() => this._toggleSelectAll(filteredSessions)}
                                  />
                                  <span>Select all</span>
                                  <span class="selection-count">(${selectedCount} selected)</span>
                              </label>
                              <div class="toolbar-actions">
                                  <button class="action-btn" @click=${() => { this._selectedIds = []; }}>Clear</button>
                                  <button class="action-btn danger" @click=${this._deleteSelected}>
                                      ${this._renderBinIcon()} Delete (${selectedCount})
                                  </button>
                              </div>
                          </div>
                      `
                    : ''}

                <div class="sessions-list">
                    ${this.loading ? html`<div class="empty" style="margin:var(--space-md);">Loading sessions...</div>` : ''}
                    ${!this.loading && filteredSessions.length === 0 ? html`<div class="empty" style="margin:var(--space-md);">No matching sessions.</div>` : ''}
                    ${!this.loading
                        ? filteredSessions.map(session => {
                              const selected = this._isSelected(session.sessionId);
                              return html`
                                  <div
                                      class="session-card ${selected ? 'selected' : ''}"
                                      role="button"
                                      tabindex="0"
                                      @click=${() => this.openSession(session.sessionId)}
                                      @keydown=${e => {
                                          if (e.key === 'Enter' || e.key === ' ') {
                                              e.preventDefault();
                                              this.openSession(session.sessionId);
                                          }
                                      }}
                                  >
                                      <div class="session-row-left">
                                          <input
                                              type="checkbox"
                                              class="session-checkbox"
                                              aria-label="Select session"
                                              .checked=${selected}
                                              @click=${e => e.stopPropagation()}
                                              @change=${e => this._toggleSelect(session.sessionId, e)}
                                          />
                                          <div class="session-left">
                                              <span class="session-profile">${this._getProfileLabel(session)}</span>
                                              <span class="session-date">${this.formatDate(session.createdAt)} · ${this.formatTime(session.createdAt)}</span>
                                          </div>
                                      </div>
                                      <div class="session-right">
                                          ${session.messageCount > 0 ? html`<span class="session-badge">${session.messageCount}</span>` : ''}
                                          <button
                                              class="delete-row-btn"
                                              title="Delete chat"
                                              aria-label="Delete chat"
                                              @click=${e => this._deleteSession(session.sessionId, e)}
                                          >
                                              ${this._renderBinIcon()}
                                          </button>
                                      </div>
                                  </div>
                              `;
                          })
                        : ''}
                </div>
            </section>
        `;
    }

    renderDetailView() {
        const conversationCount = this.collectConversation(this.selectedSession).length;
        const screenCount = this.selectedSession?.screenAnalysisHistory?.length || 0;

        return html`
            <div class="page-title">Session Detail</div>
            <div class="detail-top">
                <div class="detail-top-left">
                    <button class="back-btn" @click=${this.closeSession}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="15 18 9 12 15 6"/>
                        </svg>
                    </button>
                    <span class="detail-info">${this._getProfileLabel(this.selectedSession)} · ${this.formatDate(this.selectedSession.createdAt)} · ${this.formatTime(this.selectedSession.createdAt)}</span>
                </div>
                <button class="action-btn danger" @click=${() => this._deleteSession(this.selectedSessionId)} title="Delete chat">
                    ${this._renderBinIcon()} Delete
                </button>
            </div>
            <div class="tab-row">
                <button class="tab-btn ${this.activeTab === 'conversation' ? 'active' : ''}" @click=${() => { this.activeTab = 'conversation'; }}>
                    Conversation (${conversationCount})
                </button>
                <button class="tab-btn ${this.activeTab === 'screen' ? 'active' : ''}" @click=${() => { this.activeTab = 'screen'; }}>
                    Screen (${screenCount})
                </button>
                <button class="tab-btn ${this.activeTab === 'context' ? 'active' : ''}" @click=${() => { this.activeTab = 'context'; }}>
                    Context
                </button>
            </div>
            <section class="details-scroll">
                ${this.renderTabContent()}
            </section>
        `;
    }

    render() {
        return html`
            <div class="unified-page">
                <div class="unified-wrap">
                    ${this.selectedSession ? this.renderDetailView() : this.renderListView()}
                </div>
            </div>
        `;
    }
}

customElements.define('history-view', HistoryView);
