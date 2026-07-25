const currentUser = guardRole('teamLeader');
initNotifBell();

const tabTitles = {
  overview: 'Overview',
  recruiters: 'Recruiters',
  forms: 'Candidate Forms',
  accepted: 'Accepted Candidates',
  balance: 'Balance'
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
  if (tab === 'recruiters') loadRecruiters();
  if (tab === 'forms') loadForms();
  if (tab === 'accepted') loadAcceptedForms();
  if (tab === 'balance') loadBalance();
}

async function loadOverview() {
  try {
    const [pendingData, allRcData, formsData] = await Promise.all([
      apiFetch('/api/team-leader/recruiters/pending'),
      apiFetch('/api/team-leader/recruiters'),
      apiFetch('/api/team-leader/forms')
    ]);

    document.getElementById('statRow').innerHTML = `
      <div class="stat-card"><div class="label">Your balance</div><div class="value">${currentUser.balance}</div></div>
      <div class="stat-card"><div class="label">Recruiters</div><div class="value">${allRcData.recruiters.length}</div></div>
      <div class="stat-card"><div class="label">Candidate forms</div><div class="value">${formsData.forms.length}</div></div>
      <div class="stat-card"><div class="label">Pending approvals</div><div class="value">${pendingData.recruiters.length}</div></div>
    `;

    renderPendingRCTable(document.getElementById('overviewPendingRC'), pendingData.recruiters);
  } catch (err) {
    console.error(err);
  }
}

async function loadRecruiters() {
  try {
    const [pendingData, allData] = await Promise.all([
      apiFetch('/api/team-leader/recruiters/pending'),
      apiFetch('/api/team-leader/recruiters')
    ]);
    renderPendingRCTable(document.getElementById('pendingRCList'), pendingData.recruiters);
    renderAllRCTable(document.getElementById('allRCList'), allData.recruiters);
  } catch (err) {
    console.error(err);
  }
}

function renderPendingRCTable(container, list) {
  if (!list.length) {
    container.innerHTML = '<div class="empty-state">No pending recruiter requests.</div>';
    return;
  }
  container.innerHTML = `
    <table>
      <thead><tr><th>Name</th><th>Email</th><th>Requested</th><th></th></tr></thead>
      <tbody>
        ${list.map((rc) => `
          <tr>
            <td>${escapeHtml(rc.name)}</td>
            <td>${escapeHtml(rc.email)}</td>
            <td>${new Date(rc.createdAt).toLocaleDateString()}</td>
            <td>
              <button class="btn small" data-approve="${rc.id}">Approve</button>
              <button class="btn danger small" data-reject="${rc.id}">Reject</button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
  container.querySelectorAll('[data-approve]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await apiFetch(`/api/team-leader/recruiters/${btn.dataset.approve}/approve`, { method: 'POST' });
      switchTab(document.querySelector('.tab-link.active').dataset.tab);
    });
  });
  container.querySelectorAll('[data-reject]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await apiFetch(`/api/team-leader/recruiters/${btn.dataset.reject}/reject`, { method: 'POST' });
      switchTab(document.querySelector('.tab-link.active').dataset.tab);
    });
  });
}

function renderAllRCTable(container, list) {
  if (!list.length) {
    container.innerHTML = '<div class="empty-state">No recruiters yet.</div>';
    return;
  }
  container.innerHTML = `
    <table>
      <thead><tr><th>Name</th><th>Email</th><th>Status</th><th>Balance</th></tr></thead>
      <tbody>
        ${list.map((rc) => `
          <tr>
            <td>${escapeHtml(rc.name)}</td>
            <td>${escapeHtml(rc.email)}</td>
            <td>${statusBadge(rc.status)}</td>
            <td>${rc.balance}</td>
            <td><button class="btn danger small" data-remove-recruiter="${rc.id}">Remove</button></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    <p class="hint">Balances are set by your unit manager.</p>
  `;
  container.querySelectorAll('[data-remove-recruiter]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm(`Remove ${escapeHtml(btn.dataset.removeRecruiter)}?`)) return;
      await apiFetch(`/api/team-leader/recruiters/${btn.dataset.removeRecruiter}`, { method: 'DELETE' });
      switchTab(document.querySelector('.tab-link.active').dataset.tab);
    });
  });
}

async function loadForms() {
  document.getElementById('formsListView').classList.remove('hidden');
  document.getElementById('formDetailView').classList.add('hidden');
  try {
    const data = await apiFetch('/api/team-leader/forms');
    const container = document.getElementById('formsList');
    if (!data.forms.length) {
      container.innerHTML = '<div class="empty-state">No candidate forms yet.</div>';
      return;
    }
    container.innerHTML = `
      <table>
        <thead><tr><th>Candidate</th><th>Recruiter</th><th>Stage</th><th>Submitted</th></tr></thead>
        <tbody>
          ${data.forms.map((f) => `
            <tr style="cursor:pointer" data-form-id="${f._id}">
              <td>${escapeHtml(f.candidateName)}</td>
              <td>${escapeHtml(f.recruiterName)}</td>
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

async function loadAcceptedForms() {
  document.getElementById('acceptedFormsList').innerHTML = '';
  try {
    const data = await apiFetch('/api/team-leader/forms/accepted');
    const container = document.getElementById('acceptedFormsList');
    if (!data.forms.length) {
      container.innerHTML = '<div class="empty-state">No accepted candidates yet.</div>';
      return;
    }
    container.innerHTML = `
      <table>
        <thead><tr><th>Candidate</th><th>Recruiter</th><th>Stage</th><th>Accepted</th></tr></thead>
        <tbody>
          ${data.forms.map((f) => `
            <tr style="cursor:pointer" data-form-id="${f._id}">
              <td>${escapeHtml(f.candidateName)}</td>
              <td>${escapeHtml(f.recruiterName)}</td>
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

async function openFormDetail(id) {
  try {
    const data = await apiFetch(`/api/team-leader/forms/${id}`);
    document.getElementById('formsListView').classList.add('hidden');
    const detailView = document.getElementById('formDetailView');
    detailView.classList.remove('hidden');

    renderFormDetail(detailView, data.form, {
      updateUrl: (f) => `/api/team-leader/forms/${f._id}`,
      onBack: () => loadForms(),
      onSaved: (updated) => { data.form = updated; }
    });
  } catch (err) {
    console.error(err);
  }
}

async function openAcceptedFormDetail(id) {
  try {
    const data = await apiFetch(`/api/team-leader/forms/${id}`);
    document.getElementById('acceptedFormsList').innerHTML = '';
    const detailView = document.getElementById('formDetailView');
    detailView.classList.remove('hidden');

    renderFormDetail(detailView, data.form, {
      updateUrl: (f) => `/api/team-leader/forms/${f._id}`,
      onBack: () => loadAcceptedForms(),
      onSaved: (updated) => { data.form = updated; }
    });
  } catch (err) {
    console.error(err);
  }
}

async function loadBalance() {
  try {
    const data = await apiFetch('/api/auth/me');
    document.getElementById('balanceValue').textContent = data.user.balance;
  } catch (err) {
    console.error(err);
  }
}

loadOverview();
