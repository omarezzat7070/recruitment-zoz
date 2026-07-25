guardRole('unitManager');
initNotifBell();

const tabTitles = {
  overview: 'Overview',
  teamleaders: 'Team Leaders',
  recruiters: 'Recruiters',
  forms: 'Candidate Forms',
  accepted: 'Accepted Candidates',
  rejected: 'Rejected Candidates',
  otherumcandidates: 'Other UM Candidates',
  profile: 'Profile'
};

document.querySelectorAll('.tab-link').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

function switchTab(tab) {
  document.querySelectorAll('.tab-link').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.content > section').forEach((s) => s.classList.add('hidden'));
  document.getElementById(`tab-${tab}`).classList.remove('hidden');
  document.getElementById('pageTitle').textContent = tabTitles[tab];

  if (tab === 'overview') loadOverview();
  if (tab === 'teamleaders') loadTeamLeaders();
  if (tab === 'recruiters') loadRecruiters();
  if (tab === 'forms') loadForms();
  if (tab === 'accepted') loadAcceptedForms();
  if (tab === 'rejected') loadRejectedForms();
  if (tab === 'otherumcandidates') loadOtherUMCandidates();
  if (tab === 'profile') loadProfile();
}

// ---------- Overview ----------
async function loadOverview() {
  try {
    const [tlData, rcData, formsData, pendingData] = await Promise.all([
      apiFetch('/api/unit-manager/team-leaders'),
      apiFetch('/api/unit-manager/recruiters'),
      apiFetch('/api/unit-manager/forms'),
      apiFetch('/api/unit-manager/team-leaders/pending')
    ]);

    document.getElementById('statRow').innerHTML = `
      <div class="stat-card"><div class="label">Team leaders</div><div class="value">${tlData.teamLeaders.length}</div></div>
      <div class="stat-card"><div class="label">Recruiters</div><div class="value">${rcData.recruiters.length}</div></div>
      <div class="stat-card"><div class="label">Candidate forms</div><div class="value">${formsData.forms.length}</div></div>
      <div class="stat-card"><div class="label">Pending approvals</div><div class="value">${pendingData.teamLeaders.length}</div></div>
    `;

    renderPendingTLTable(document.getElementById('overviewPendingTL'), pendingData.teamLeaders);
  } catch (err) {
    console.error(err);
  }
}

// ---------- Team Leaders ----------
async function loadTeamLeaders() {
  try {
    const [pendingData, allData] = await Promise.all([
      apiFetch('/api/unit-manager/team-leaders/pending'),
      apiFetch('/api/unit-manager/team-leaders')
    ]);

    renderPendingTLTable(document.getElementById('pendingTLList'), pendingData.teamLeaders);
    renderAllTLTable(document.getElementById('allTLList'), allData.teamLeaders);
  } catch (err) {
    console.error(err);
  }
}

function renderPendingTLTable(container, list) {
  if (!list.length) {
    container.innerHTML = '<div class="empty-state">No pending team leader requests.</div>';
    return;
  }
  container.innerHTML = `
    <table>
      <thead><tr><th>Name</th><th>Email</th><th>Requested</th><th></th></tr></thead>
      <tbody>
        ${list.map((tl) => `
          <tr>
            <td>${escapeHtml(tl.name)}</td>
            <td>${escapeHtml(tl.email)}</td>
            <td>${new Date(tl.createdAt).toLocaleDateString()}</td>
            <td>
              <button class="btn small" data-approve="${tl.id}">Approve</button>
              <button class="btn danger small" data-reject="${tl.id}">Reject</button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
  container.querySelectorAll('[data-approve]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await apiFetch(`/api/unit-manager/team-leaders/${btn.dataset.approve}/approve`, { method: 'POST' });
      switchTab(document.querySelector('.tab-link.active').dataset.tab);
    });
  });
  container.querySelectorAll('[data-reject]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await apiFetch(`/api/unit-manager/team-leaders/${btn.dataset.reject}/reject`, { method: 'POST' });
      switchTab(document.querySelector('.tab-link.active').dataset.tab);
    });
  });
}

function renderAllTLTable(container, list) {
  if (!list.length) {
    container.innerHTML = '<div class="empty-state">No team leaders yet.</div>';
    return;
  }
  container.innerHTML = `
    <table>
      <thead><tr><th>Name</th><th>Email</th><th>Status</th><th>Balance</th><th></th></tr></thead>
      <tbody>
        ${list.map((tl) => `
          <tr>
            <td>${escapeHtml(tl.name)}</td>
            <td>${escapeHtml(tl.email)}</td>
            <td>${statusBadge(tl.status)}</td>
            <td><input type="number" style="width:100px" value="${tl.balance}" data-balance-input="${tl.id}" /></td>
            <td>
              <button class="btn small" data-save-balance="${tl.id}">Save</button>
              <button class="btn danger small" data-remove-team-leader="${tl.id}">Remove</button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
  container.querySelectorAll('[data-save-balance]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.saveBalance;
      const input = container.querySelector(`[data-balance-input="${id}"]`);
      btn.disabled = true;
      try {
        await apiFetch(`/api/unit-manager/users/${id}/balance`, { method: 'PUT', body: { balance: Number(input.value) } });
        btn.textContent = 'Saved';
        setTimeout(() => { btn.textContent = 'Save'; btn.disabled = false; }, 1200);
      } catch {
        btn.disabled = false;
      }
    });
  });
  container.querySelectorAll('[data-remove-team-leader]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm(`Remove ${escapeHtml(btn.dataset.removeTeamLeader)}?`)) return;
      await apiFetch(`/api/unit-manager/team-leaders/${btn.dataset.removeTeamLeader}`, { method: 'DELETE' });
      switchTab(document.querySelector('.tab-link.active').dataset.tab);
    });
  });
}

// ---------- Recruiters ----------
async function loadRecruiters() {
  try {
    const data = await apiFetch('/api/unit-manager/recruiters');
    const container = document.getElementById('allRecruitersList');
    if (!data.recruiters.length) {
      container.innerHTML = '<div class="empty-state">No recruiters yet.</div>';
      return;
    }
    container.innerHTML = `
      <table>
        <thead><tr><th>Name</th><th>Email</th><th>Team leader</th><th>Status</th><th>Balance</th><th></th></tr></thead>
        <tbody>
          ${data.recruiters.map((rc) => `
            <tr>
              <td>${escapeHtml(rc.name)}</td>
              <td>${escapeHtml(rc.email)}</td>
              <td>${escapeHtml(rc.teamLeaderName)}</td>
              <td>${statusBadge(rc.status)}</td>
              <td><input type="number" style="width:100px" value="${rc.balance}" data-balance-input="${rc.id}" /></td>
              <td>
                <button class="btn small" data-save-balance="${rc.id}">Save</button>
                <button class="btn danger small" data-remove-recruiter="${rc.id}">Remove</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    container.querySelectorAll('[data-save-balance]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.saveBalance;
        const input = container.querySelector(`[data-balance-input="${id}"]`);
        btn.disabled = true;
        try {
          await apiFetch(`/api/unit-manager/users/${id}/balance`, { method: 'PUT', body: { balance: Number(input.value) } });
          btn.textContent = 'Saved';
          setTimeout(() => { btn.textContent = 'Save'; btn.disabled = false; }, 1200);
        } catch {
          btn.disabled = false;
        }
      });
    });
    container.querySelectorAll('[data-remove-recruiter]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm(`Remove ${escapeHtml(btn.dataset.removeRecruiter)}?`)) return;
        await apiFetch(`/api/unit-manager/recruiters/${btn.dataset.removeRecruiter}`, { method: 'DELETE' });
        switchTab(document.querySelector('.tab-link.active').dataset.tab);
      });
    });
  } catch (err) {
    console.error(err);
  }
}

// ---------- Forms ----------
async function loadForms() {
  document.getElementById('formsListView').classList.remove('hidden');
  document.getElementById('formDetailView').classList.add('hidden');
  try {
    const data = await apiFetch('/api/unit-manager/forms');
    const container = document.getElementById('formsList');
    if (!data.forms.length) {
      container.innerHTML = '<div class="empty-state">No candidate forms yet.</div>';
      return;
    }
    container.innerHTML = `
      <table>
        <thead><tr><th>Candidate</th><th>Recruiter</th><th>Team leader</th><th>Stage</th><th>Submitted</th></tr></thead>
        <tbody>
          ${data.forms.map((f) => `
            <tr style="cursor:pointer" data-form-id="${f._id}">
              <td>${escapeHtml(f.candidateName)}</td>
              <td>${escapeHtml(f.recruiterName)}</td>
              <td>${escapeHtml(f.teamLeaderName)}</td>
              <td>${f.stage ? escapeHtml(f.stage) : '<span class="hint">—</span>'} ${f.decision === 'accepted' ? '✅' : f.decision === 'rejected' ? '❌' : ''}</td>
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

async function loadAcceptedForms() {
  document.getElementById('acceptedFormsList').innerHTML = '';
  try {
    const data = await apiFetch('/api/unit-manager/forms/accepted');
    const container = document.getElementById('acceptedFormsList');
    if (!data.forms.length) {
      container.innerHTML = '<div class="empty-state">No accepted candidates yet.</div>';
      return;
    }
    container.innerHTML = `
      <table>
        <thead><tr><th>Candidate</th><th>Recruiter</th><th>Team leader</th><th>Stage</th><th>Accepted</th></tr></thead>
        <tbody>
          ${data.forms.map((f) => `
            <tr style="cursor:pointer" data-form-id="${f._id}">
              <td>${escapeHtml(f.candidateName)}</td>
              <td>${escapeHtml(f.recruiterName)}</td>
              <td>${escapeHtml(f.teamLeaderName)}</td>
              <td>${f.stage ? escapeHtml(f.stage) : '<span class="hint">—</span>'}</td>
              <td>${new Date(f.updatedAt).toLocaleDateString()}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    container.querySelectorAll('[data-form-id]').forEach((row) => {
      row.addEventListener('click', () => openAcceptedFormDetail(row.dataset.formId));
    });
  } catch (err) {
    console.error(err);
  }
}

async function loadRejectedForms() {
  document.getElementById('rejectedFormsList').innerHTML = '';
  try {
    const data = await apiFetch('/api/unit-manager/forms/rejected');
    const container = document.getElementById('rejectedFormsList');
    if (!data.forms.length) {
      container.innerHTML = '<div class="empty-state">No rejected candidates yet.</div>';
      return;
    }
    container.innerHTML = `
      <table>
        <thead><tr><th>Candidate</th><th>Recruiter</th><th>Team leader</th><th>Stage</th><th>Rejected</th></tr></thead>
        <tbody>
          ${data.forms.map((f) => `
            <tr style="cursor:pointer" data-form-id="${f._id}">
              <td>${escapeHtml(f.candidateName)}</td>
              <td>${escapeHtml(f.recruiterName)}</td>
              <td>${escapeHtml(f.teamLeaderName)}</td>
              <td>${f.stage ? escapeHtml(f.stage) : '<span class="hint">—</span>'}</td>
              <td>${new Date(f.updatedAt).toLocaleDateString()}</td>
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

async function loadOtherUMCandidates() {
  try {
    const data = await apiFetch('/api/unit-manager/forms/other-unit-managers');
    const container = document.getElementById('otherUMCandidatesList');
    if (!data.groupedForms.length) {
      container.innerHTML = '<div class="empty-state">No forms from other unit managers yet.</div>';
      return;
    }

    container.innerHTML = data.groupedForms.map((group) => `
      <div class="card" style="margin-bottom:16px;">
        <div class="card-head"><h3>${escapeHtml(group.unitManagerName)}</h3></div>
        <table>
          <thead><tr><th>Candidate</th><th>Recruiter</th><th>Team leader</th><th>Stage</th><th>Submitted</th></tr></thead>
          <tbody>
            ${group.forms.map((f) => `
              <tr style="cursor:pointer" data-form-id="${f._id}">
                <td>${escapeHtml(f.candidateName)}</td>
                <td>${escapeHtml(f.recruiterName)}</td>
                <td>${escapeHtml(f.teamLeaderName)}</td>
                <td>${f.stage ? escapeHtml(f.stage) : '<span class="hint">—</span>'}</td>
                <td>${new Date(f.createdAt).toLocaleDateString()}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `).join('');

    container.querySelectorAll('[data-form-id]').forEach((row) => {
      row.addEventListener('click', () => openFormDetail(row.dataset.formId));
    });
  } catch (err) {
    console.error(err);
  }
}

async function openFormDetail(id) {
  try {
    const data = await apiFetch(`/api/unit-manager/forms/${id}`);
    document.getElementById('formsListView').classList.add('hidden');
    const detailView = document.getElementById('formDetailView');
    detailView.classList.remove('hidden');

    renderFormDetail(detailView, data.form, {
      updateUrl: (f) => `/api/unit-manager/forms/${f._id}`,
      onBack: () => loadForms(),
      onSaved: (updated) => { data.form = updated; }
    });
  } catch (err) {
    console.error(err);
  }
}

async function openAcceptedFormDetail(id) {
  try {
    const data = await apiFetch(`/api/unit-manager/forms/${id}`);
    document.getElementById('acceptedFormsList').innerHTML = '';
    const detailView = document.getElementById('formDetailView');
    detailView.classList.remove('hidden');

    renderFormDetail(detailView, data.form, {
      updateUrl: (f) => `/api/unit-manager/forms/${f._id}`,
      onBack: () => loadAcceptedForms(),
      onSaved: (updated) => { data.form = updated; }
    });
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
          <div class="field"><label>Email</label><div>${escapeHtml(data.user.email)}</div></div>
          <div class="field"><label>Phone</label><div>${escapeHtml(data.user.phoneNumber || '—')}</div></div>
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

loadOverview();
