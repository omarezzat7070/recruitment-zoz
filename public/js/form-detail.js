// Renders a read/edit view of one candidate form into `container`.
// options: { updateUrl(form) => string, onBack: fn, onSaved: fn }
function renderFormDetail(container, form, options) {
  const { updateUrl, onBack, onSaved } = options;
  const isAccepted = form.decision === 'accepted';
  const isRejected = form.decision === 'rejected';

  container.innerHTML = `
    <button class="btn secondary small" id="backBtn" style="margin-bottom:16px;">&larr; Back to list</button>
    <div class="card">
      <div class="card-head">
        <h3>${escapeHtml(form.candidateName)}</h3>
        ${form.stage ? `<span class="badge approved">${escapeHtml(form.stage)}</span>` : ''}
        ${form.decision === 'accepted' ? `<span class="badge approved">✓ Accepted</span>` : ''}
        ${form.decision === 'rejected' ? `<span class="badge rejected">✕ Rejected</span>` : ''}
      </div>
      <div id="formAlert"></div>

      <div class="annot recruiter">
        <span class="annot-tag">Recruiter input · ${escapeHtml(form.recruiterName || '')}</span>
        <div class="form-grid">
          <div class="field">
            <label>Candidate name</label>
            <input type="text" id="f_candidateName" value="${escapeHtml(form.candidateName)}" />
          </div>
          <div class="field">
            <label>Phone number</label>
            <input type="tel" id="f_phoneNumber" value="${escapeHtml(form.phoneNumber)}" />
          </div>
          <div class="field">
            <label>WhatsApp number</label>
            <input type="tel" id="f_whatsappNumber" value="${escapeHtml(form.whatsappNumber)}" />
          </div>
          <div class="field">
            <label>Voice link</label>
            <input type="text" id="f_voiceLink" value="${escapeHtml(form.voiceLink)}" />
          </div>
          <div class="field">
            <label>Online interview time</label>
            <input type="datetime-local" id="f_onlineInterviewTime" value="${toDatetimeLocal(form.onlineInterviewTime)}" />
          </div>
          <div class="field">
            <label>Offline interview time</label>
            <input type="datetime-local" id="f_offlineInterviewTime" value="${toDatetimeLocal(form.offlineInterviewTime)}" />
          </div>
          <div class="field">
            <label>Batch time</label>
            ${isAccepted && form.batchTime ? `<div>${escapeHtml(new Date(form.batchTime).toLocaleString())}</div>` : `<input type="datetime-local" id="f_batchTime" value="${toDatetimeLocal(form.batchTime)}" />`}
          </div>
        </div>
        <div class="field">
          <label>Online interview notes</label>
          <textarea id="f_onlineInterviewNotes">${escapeHtml(form.onlineInterviewNotes)}</textarea>
        </div>
        <div class="field">
          <label>Offline interview notes</label>
          <textarea id="f_offlineInterviewNotes">${escapeHtml(form.offlineInterviewNotes)}</textarea>
        </div>
        <div class="field">
          <label>Offer</label>
          <textarea id="f_offer">${escapeHtml(form.offer)}</textarea>
        </div>
        <div class="field">
          <label>Experience</label>
          <textarea id="f_experience">${escapeHtml(form.experience)}</textarea>
        </div>
        <div class="field">
          <label>CV</label>
          <div>${form.cvFileId ? `<a href="/api/files/${form.cvFileId}" target="_blank" rel="noopener">${escapeHtml(form.cvFileName || 'Download CV')}</a>` : '<span class="hint">No CV attached.</span>'}</div>
        </div>
        <div class="form-grid">
          <div class="field">
            <label>Team leader</label>
            <input type="text" id="f_teamLeaderName" value="${escapeHtml(form.teamLeaderName)}" />
          </div>
          <div class="field">
            <label>Unit manager</label>
            <input type="text" id="f_unitManagerName" value="${escapeHtml(form.unitManagerName)}" />
          </div>
        </div>
      </div>

      <div class="annot teamlead">
        <span class="annot-tag">Team Leader / Unit Manager review</span>
        <div class="field">
          <label>Notes</label>
          <textarea id="f_notes">${escapeHtml(form.notes)}</textarea>
        </div>
        <div class="field">
          <label>Feedback</label>
          <textarea id="f_feedback">${escapeHtml(form.feedback)}</textarea>
        </div>
        <div class="field">
          <label>Stage</label>
          <select id="f_stage">
            <option value="">Select stage</option>
            <option value="1st interview" ${form.stage === '1st interview' ? 'selected' : ''}>1st interview</option>
            <option value="2nd interview" ${form.stage === '2nd interview' ? 'selected' : ''}>2nd interview</option>
          </select>
        </div>
        <div class="field">
          <label>Decision</label>
          ${isAccepted ? `<button type="button" class="btn small selected" disabled>✓ Accepted</button>` : isRejected ? `<button type="button" class="btn danger small selected" disabled>✕ Rejected</button>` : `<div class="decision-buttons">
            <button type="button" class="btn small ${form.decision === 'accepted' ? 'selected' : ''}" id="acceptBtn">✓ Accept</button>
            <button type="button" class="btn danger small ${form.decision === 'rejected' ? 'selected' : ''}" id="rejectBtn">✕ Reject</button>
          </div>`}
          <input type="hidden" id="f_decision" value="${escapeHtml(form.decision)}" />
        </div>
      </div>

      <button class="btn" id="saveFormBtn">Save changes</button>
    </div>
  `;

  container.querySelector('#backBtn').addEventListener('click', onBack);

  const decisionInput = container.querySelector('#f_decision');
  if (!isAccepted && !isRejected) {
    container.querySelector('#acceptBtn').addEventListener('click', () => {
      decisionInput.value = 'accepted';
      container.querySelector('#acceptBtn').classList.add('selected');
      container.querySelector('#rejectBtn').classList.remove('selected');
    });
    container.querySelector('#rejectBtn').addEventListener('click', () => {
      decisionInput.value = 'rejected';
      container.querySelector('#rejectBtn').classList.add('selected');
      container.querySelector('#acceptBtn').classList.remove('selected');
    });
  }

  container.querySelector('#saveFormBtn').addEventListener('click', async () => {
    const alertBox = container.querySelector('#formAlert');
    const saveBtn = container.querySelector('#saveFormBtn');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving...';

      let stageValue = container.querySelector('#f_stage').value;
      const decisionValue = decisionInput.value;
      if (decisionValue === 'accepted' && stageValue === '1st interview') {
        stageValue = '2nd interview';
        const stageSelect = container.querySelector('#f_stage');
        if (stageSelect) stageSelect.value = '2nd interview';
      }

      const body = {
      candidateName: container.querySelector('#f_candidateName').value,
      phoneNumber: container.querySelector('#f_phoneNumber').value,
      whatsappNumber: container.querySelector('#f_whatsappNumber').value,
      voiceLink: container.querySelector('#f_voiceLink').value,
      onlineInterviewTime: container.querySelector('#f_onlineInterviewTime').value || null,
      offlineInterviewTime: container.querySelector('#f_offlineInterviewTime').value || null,
        batchTime: container.querySelector('#f_batchTime') ? container.querySelector('#f_batchTime').value || null : null,
      onlineInterviewNotes: container.querySelector('#f_onlineInterviewNotes').value,
      offlineInterviewNotes: container.querySelector('#f_offlineInterviewNotes').value,
      offer: container.querySelector('#f_offer').value,
      experience: container.querySelector('#f_experience').value,
      teamLeaderName: container.querySelector('#f_teamLeaderName').value,
      unitManagerName: container.querySelector('#f_unitManagerName').value,
      notes: container.querySelector('#f_notes').value,
      feedback: container.querySelector('#f_feedback').value,
        stage: stageValue,
        decision: decisionValue
    };

    try {
      const data = await apiFetch(updateUrl(form), { method: 'PUT', body });
      showAlert(alertBox, 'Saved.', 'success');
      if (onSaved) onSaved(data.form);
    } catch (err) {
      showAlert(alertBox, err.message);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save changes';
    }
  });
}
