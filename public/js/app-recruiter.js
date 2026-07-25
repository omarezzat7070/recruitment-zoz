const currentUser = guardRole('recruiter');
initNotifBell();

// Pre-fill the team leader name field from signup, if known
document.getElementById('teamLeaderName').value = currentUser.teamLeaderName || '';

const tabTitles = { newform: 'New Form', myforms: 'My Forms', balance: 'Balance', profile: 'Profile' };

document.querySelectorAll('.tab-link').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

function switchTab(tab) {
  document.querySelectorAll('.tab-link').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.content > section').forEach((s) => s.classList.add('hidden'));
  document.getElementById(`tab-${tab}`).classList.remove('hidden');
  document.getElementById('pageTitle').textContent = tabTitles[tab];

  if (tab === 'myforms') loadMyForms();
  if (tab === 'balance') loadBalance();
  if (tab === 'profile') loadProfile();
}

// ---------- New form ----------
document.getElementById('candidateForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const alertBox = document.getElementById('newFormAlert');
  const submitBtn = document.getElementById('submitFormBtn');
  alertBox.innerHTML = '';
  submitBtn.disabled = true;
  submitBtn.textContent = 'Submitting...';

  const fd = new FormData();
  fd.append('candidateName', document.getElementById('candidateName').value);
  fd.append('teamLeaderName', document.getElementById('teamLeaderName').value);
  fd.append('unitManagerName', document.getElementById('unitManagerName').value);
  fd.append('phoneNumber', document.getElementById('phoneNumber').value);
  fd.append('whatsappNumber', document.getElementById('whatsappNumber').value);
  fd.append('voiceLink', document.getElementById('voiceLink').value);
  fd.append('onlineInterviewTime', document.getElementById('onlineInterviewTime').value);
  fd.append('offlineInterviewTime', document.getElementById('offlineInterviewTime').value);
  fd.append('batchTime', document.getElementById('batchTime').value);
  fd.append('onlineInterviewNotes', document.getElementById('onlineInterviewNotes').value);
  fd.append('offlineInterviewNotes', document.getElementById('offlineInterviewNotes').value);
  fd.append('offer', document.getElementById('offer').value);
  fd.append('experience', document.getElementById('experience').value);
  const cvFile = document.getElementById('cv').files[0];
  if (cvFile) fd.append('cv', cvFile);

  try {
    await apiFetch('/api/recruiter/forms', { method: 'POST', body: fd, isForm: true });
    showAlert(alertBox, 'Candidate submitted.', 'success');
    document.getElementById('candidateForm').reset();
    document.getElementById('teamLeaderName').value = currentUser.teamLeaderName || '';
  } catch (err) {
    showAlert(alertBox, err.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit candidate';
  }
});

// ---------- My forms ----------
async function loadMyForms() {
  document.getElementById('myFormsListView').classList.remove('hidden');
  document.getElementById('myFormDetailView').classList.add('hidden');
  try {
    const data = await apiFetch('/api/recruiter/forms');
    const container = document.getElementById('myFormsList');
    if (!data.forms.length) {
      container.innerHTML = '<div class="empty-state">You haven\'t submitted any candidates yet.</div>';
      return;
    }
    container.innerHTML = `
      <table>
        <thead><tr><th>Candidate</th><th>Team leader</th><th>Stage</th><th>Submitted</th></tr></thead>
        <tbody>
          ${data.forms.map((f) => `
            <tr style="cursor:pointer" data-form-id="${f._id}">
              <td>${escapeHtml(f.candidateName)}</td>
              <td>${escapeHtml(f.teamLeaderName)}</td>
              <td>${f.stage ? escapeHtml(f.stage) : '<span class="hint">—</span>'}</td>
              <td>${new Date(f.createdAt).toLocaleDateString()}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    container.querySelectorAll('[data-form-id]').forEach((row) => {
      row.addEventListener('click', () => openFormDetail(row.dataset.formId));
    });
  } catch (err) {
    console.error(err);
  }
}

async function openFormDetail(id) {
  try {
    const data = await apiFetch(`/api/recruiter/forms/${id}`);
    document.getElementById('myFormsListView').classList.add('hidden');
    const detailView = document.getElementById('myFormDetailView');
    detailView.classList.remove('hidden');
    renderRecruiterFormDetail(detailView, data.form);
  } catch (err) {
    console.error(err);
  }
}

function renderRecruiterFormDetail(container, form) {
  container.innerHTML = `
    <button class="btn secondary small" id="backBtn" style="margin-bottom:16px;">&larr; Back to my forms</button>
    <div class="card">
      <div class="card-head">
        <h3>${escapeHtml(form.candidateName)}</h3>
        ${form.stage ? `<span class="badge approved">${escapeHtml(form.stage)}</span>` : ''}
      </div>
      <div id="formAlert"></div>

      <div class="annot recruiter">
        <span class="annot-tag">Your input</span>
        <div class="form-grid">
          <div class="field"><label>Candidate name</label><input type="text" id="f_candidateName" value="${escapeHtml(form.candidateName)}" /></div>
          <div class="field"><label>Team leader</label><input type="text" id="f_teamLeaderName" value="${escapeHtml(form.teamLeaderName)}" /></div>
          <div class="field"><label>Unit manager</label><input type="text" id="f_unitManagerName" value="${escapeHtml(form.unitManagerName)}" /></div>
          <div class="field"><label>Phone number</label><input type="tel" id="f_phoneNumber" value="${escapeHtml(form.phoneNumber)}" /></div>
          <div class="field"><label>WhatsApp number</label><input type="tel" id="f_whatsappNumber" value="${escapeHtml(form.whatsappNumber)}" /></div>
          <div class="field"><label>Voice link</label><input type="text" id="f_voiceLink" value="${escapeHtml(form.voiceLink)}" /></div>
          <div class="field"><label>Online interview time</label><input type="datetime-local" id="f_onlineInterviewTime" value="${toDatetimeLocal(form.onlineInterviewTime)}" /></div>
          <div class="field"><label>Offline interview time</label><input type="datetime-local" id="f_offlineInterviewTime" value="${toDatetimeLocal(form.offlineInterviewTime)}" /></div>          <div class="field"><label>Batch time</label><input type="datetime-local" id="f_batchTime" value="${toDatetimeLocal(form.batchTime)}" /></div>        </div>
        <div class="field"><label>Online interview details</label><textarea id="f_onlineInterviewNotes">${escapeHtml(form.onlineInterviewNotes)}</textarea></div>
        <div class="field"><label>Offline interview details</label><textarea id="f_offlineInterviewNotes">${escapeHtml(form.offlineInterviewNotes)}</textarea></div>
        <div class="field"><label>Offer</label><textarea id="f_offer">${escapeHtml(form.offer)}</textarea></div>
        <div class="field"><label>Experience</label><textarea id="f_experience">${escapeHtml(form.experience)}</textarea></div>
        <div class="field">
          <label>CV</label>
          <div style="margin-bottom:8px;">${form.cvFileId ? `<a href="/api/files/${form.cvFileId}" target="_blank" rel="noopener">${escapeHtml(form.cvFileName || 'Download current CV')}</a>` : '<span class="hint">No CV attached.</span>'}</div>
          <input type="file" id="f_cv" accept=".pdf,.doc,.docx" />
          <div class="hint">Upload a new file to replace the current CV.</div>
        </div>
      </div>

      <div class="annot teamlead">
        <span class="annot-tag">Team Leader / Unit Manager review (read-only)</span>
        <div class="field"><label>Notes</label><div>${form.notes ? escapeHtml(form.notes) : '<span class="hint">No notes yet.</span>'}</div></div>
        <div class="field"><label>Feedback</label><div>${form.feedback ? escapeHtml(form.feedback) : '<span class="hint">No feedback yet.</span>'}</div></div>
        <div class="field"><label>Stage</label><div>${form.stage ? escapeHtml(form.stage) : '<span class="hint">Not set yet.</span>'}</div></div>
      </div>

      <button class="btn" id="saveFormBtn">Save changes</button>
    </div>
  `;

  container.querySelector('#backBtn').addEventListener('click', () => loadMyForms());

  container.querySelector('#saveFormBtn').addEventListener('click', async () => {
    const alertBox = container.querySelector('#formAlert');
    const saveBtn = container.querySelector('#saveFormBtn');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving...';

    const fd = new FormData();
    fd.append('candidateName', container.querySelector('#f_candidateName').value);
    fd.append('teamLeaderName', container.querySelector('#f_teamLeaderName').value);
    fd.append('unitManagerName', container.querySelector('#f_unitManagerName').value);
    fd.append('phoneNumber', container.querySelector('#f_phoneNumber').value);
    fd.append('whatsappNumber', container.querySelector('#f_whatsappNumber').value);
    fd.append('voiceLink', container.querySelector('#f_voiceLink').value);
    fd.append('onlineInterviewTime', container.querySelector('#f_onlineInterviewTime').value);
    fd.append('offlineInterviewTime', container.querySelector('#f_offlineInterviewTime').value);
    fd.append('batchTime', container.querySelector('#f_batchTime').value);
    fd.append('onlineInterviewNotes', container.querySelector('#f_onlineInterviewNotes').value);
    fd.append('offlineInterviewNotes', container.querySelector('#f_offlineInterviewNotes').value);
    fd.append('offer', container.querySelector('#f_offer').value);
    fd.append('experience', container.querySelector('#f_experience').value);
    const newCv = container.querySelector('#f_cv').files[0];
    if (newCv) fd.append('cv', newCv);

    try {
      const data = await apiFetch(`/api/recruiter/forms/${form._id}`, { method: 'PUT', body: fd, isForm: true });
      showAlert(alertBox, 'Saved.', 'success');
      renderRecruiterFormDetail(container, data.form);
    } catch (err) {
      showAlert(alertBox, err.message);
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save changes';
    }
  });
}

// ---------- Balance ----------
async function loadBalance() {
  try {
    const data = await apiFetch('/api/auth/me');
    document.getElementById('balanceValue').textContent = data.user.balance;
  } catch (err) {
    console.error(err);
  }
}

async function loadProfile() {
  try {
    const data = await apiFetch('/api/auth/me');
    const container = document.getElementById('profileFormContainer');
    container.innerHTML = `
      <div class="card" style="margin-bottom:16px;">
        <div class="card-head"><h3>Account details</h3></div>
        <div class="form-grid">
          <div class="field"><label>Role</label><div>${escapeHtml(data.user.role)}</div></div>
          <div class="field"><label>Status</label><div>${escapeHtml(data.user.status)}</div></div>
          <div class="field"><label>Team leader</label><div>${escapeHtml(data.user.teamLeaderName || '—')}</div></div>
          <div class="field"><label>Balance</label><div>${data.user.balance}</div></div>
        </div>
      </div>
      <form id="profileForm" class="form-card">
        <div class="field">
          <label for="profileName">Full name</label>
          <input type="text" id="profileName" value="${escapeHtml(data.user.name)}" required />
        </div>
        <div class="field">
          <label for="profileEmail">Email</label>
          <input type="email" id="profileEmail" value="${escapeHtml(data.user.email)}" required />
        </div>
        <div class="field">
          <label for="profilePhone">Phone number</label>
          <input type="tel" id="profilePhone" value="${escapeHtml(data.user.phoneNumber || '')}" />
        </div>
        <div class="field">
          <label for="profileCurrentPassword">Current password</label>
          <input type="password" id="profileCurrentPassword" />
        </div>
        <div class="field">
          <label for="profileNewPassword">New password</label>
          <input type="password" id="profileNewPassword" minlength="6" />
        </div>
        <button type="submit" class="btn">Save profile</button>
      </form>
    `;
    document.getElementById('profileForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = {
        name: document.getElementById('profileName').value.trim(),
        email: document.getElementById('profileEmail').value.trim(),
        phoneNumber: document.getElementById('profilePhone').value.trim(),
        currentPassword: document.getElementById('profileCurrentPassword').value,
        newPassword: document.getElementById('profileNewPassword').value
      };
      const updated = await apiFetch('/api/auth/profile', { method: 'PUT', body });
      Auth.save(Auth.getToken(), updated.user);
      loadProfile();
    });
  } catch (err) {
    console.error(err);
  }
}
