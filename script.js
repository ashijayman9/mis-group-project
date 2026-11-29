/* Paws Retreat: standalone front-end demonstration. All information is illustrative. */
'use strict';

const STORAGE_KEY = 'paws-retreat-project-v1';
const CARERS = [
  { id: 'c1', firstName: 'Aisha', lastName: 'Malik', phone: '050 000 1001', email: 'aisha@example.com' },
  { id: 'c2', firstName: 'Maya', lastName: 'Santos', phone: '050 000 1002', email: 'maya@example.com' },
  { id: 'c3', firstName: 'Omar', lastName: 'Hassan', phone: '050 000 1003', email: 'omar@example.com' },
  { id: 'c4', firstName: 'Sara', lastName: 'Khan', phone: '050 000 1004', email: 'sara@example.com' }
];
const SUITE_TYPES = {
  'Cat Condo': 'Calm, multi-level spaces designed for cats.',
  'Garden Suite': 'A dog suite with a private outdoor area.',
  'Deluxe Den': 'Extra room for larger dogs to settle in.',
  'Cosy Kennel': 'A comfortable, more affordable stay.'
};
const SUITES = [
  { id:'s1', name:'Willow', type:'Cat Condo', description:'A calm, multi-level hideaway with shelves, a soft bed and a sunny spot.', species:['Cat'], maxWeight:10, sizeSqm:8, rate:120, carerId:'c1', image:'assets/cat-condo.webp', alt:'A ginger cat in a multi-level cat suite' },
  { id:'s2', name:'Clover', type:'Garden Suite', description:'A bright room with a private outdoor area for exploring and fresh air.', species:['Dog'], maxWeight:25, sizeSqm:14, rate:180, carerId:'c2', image:'assets/garden-suite.webp', alt:'A dog relaxing near a private garden' },
  { id:'s3', name:'Oak', type:'Deluxe Den', description:'An extra-roomy space with a comfortable bed for bigger personalities.', species:['Dog'], maxWeight:50, sizeSqm:18, rate:220, carerId:'c3', image:'assets/deluxe-den.webp', alt:'A dog resting in a spacious boarding room' },
  { id:'s4', name:'Pebble', type:'Cosy Kennel', description:'A sweet and simple space with all the comfort for a relaxed stay.', species:['Dog','Cat'], maxWeight:15, sizeSqm:7, rate:100, carerId:'c4', image:'assets/deluxe-den.webp', alt:'A comfortable pet boarding room' },
  { id:'s5', name:'Moonbeam', type:'Cat Condo', description:'A peaceful cat retreat with climbing shelves and a comfy corner.', species:['Cat'], maxWeight:8, sizeSqm:9, rate:125, carerId:'c1', image:'assets/cat-condo.webp', alt:'A cat perched inside a cosy cat suite' },
  { id:'s6', name:'Sunny', type:'Garden Suite', description:'An airy suite with a private outdoor spot to enjoy the day.', species:['Dog'], maxWeight:30, sizeSqm:15, rate:190, carerId:'c2', image:'assets/garden-suite.webp', alt:'A green garden next to a dog suite' },
  { id:'s7', name:'Maple', type:'Deluxe Den', description:'A roomy retreat for larger dogs, with space to stretch out and rest.', species:['Dog'], maxWeight:45, sizeSqm:17, rate:210, carerId:'c3', image:'assets/deluxe-den.webp', alt:'A spacious and bright dog boarding room' },
  { id:'s8', name:'Cloud', type:'Cosy Kennel', description:'A welcoming, comfortable suite for a smaller cat or dog.', species:['Dog','Cat'], maxWeight:12, sizeSqm:8, rate:105, carerId:'c4', image:'assets/deluxe-den.webp', alt:'A comfortable room with a soft pet bed' }
];
const SERVICES = [
  { id:'walk', name:'Daily walk', price:40, unit:'walk' },
  { id:'groom', name:'Grooming', price:90, unit:'session' },
  { id:'train', name:'Training', price:120, unit:'session' }
];

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const money = amount => `AED ${Number(amount || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
const makeId = prefix => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function dateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
function today() { return dateString(new Date()); }
function addDays(value, count) {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + count);
  return dateString(date);
}
function nightsBetween(start, end) {
  if (!start || !end) return 0;
  return Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86400000);
}
function prettyDate(value) {
  if (!value) return '';
  return new Date(`${value}T12:00:00`).toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' });
}
function loadState() {
  const empty = { owners:[], pets:[], bookings:[], activeOwnerId:null };
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!raw || !Array.isArray(raw.owners) || !Array.isArray(raw.pets) || !Array.isArray(raw.bookings)) return empty;
    return { owners:raw.owners, pets:raw.pets, bookings:raw.bookings, activeOwnerId:raw.activeOwnerId || null };
  } catch (error) {
    console.warn('Could not load the local demo records.', error);
    return empty;
  }
}
let state = loadState();
let pendingSuiteId = null;
let chosenSuiteId = null;
let preferredPetId = null;
let editingPetId = null;
let activeFilter = 'All';
let toastTimer;
const search = { checkin:addDays(today(), 1), checkout:addDays(today(), 4), species:'', weight:0 };

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); return true; }
  catch (error) { showToast('This browser could not save the demo data.'); return false; }
}
// Refresh shared records before writing while keeping this tab's selected owner.
function syncState() {
  const selectedOwnerId = state.activeOwnerId;
  const latest = loadState();
  latest.activeOwnerId = selectedOwnerId;
  state = latest;
}
function stateSnapshot() { return JSON.parse(JSON.stringify(state)); }
function owner() { return state.owners.find(item => item.id === state.activeOwnerId); }
function petsForOwner() { return owner() ? state.pets.filter(pet => pet.ownerId === owner().id) : []; }
function carerFor(suite) { return CARERS.find(carer => carer.id === suite.carerId); }
function overlaps(aStart, aEnd, bStart, bEnd) { return aStart < bEnd && aEnd > bStart; }
function isSuiteFree(suiteId, checkin, checkout) {
  return !state.bookings.some(booking => booking.status === 'confirmed' && booking.suiteId === suiteId && overlaps(checkin, checkout, booking.checkin, booking.checkout));
}
function isPetFree(petId, checkin, checkout) {
  return !state.bookings.some(booking => booking.status === 'confirmed' && booking.petId === petId && overlaps(checkin, checkout, booking.checkin, booking.checkout));
}
function isCompatible(suite, pet) { return !!suite && !!pet && suite.species.includes(pet.species) && Number(pet.weight) <= suite.maxWeight; }
function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
}
function openDialog(dialog) {
  if (!dialog.open) dialog.showModal();
}
function closeDialog(dialog) { if (dialog.open) dialog.close(); }

function renderSuites() {
  if (!$('#search-error').hidden) {
    $('#results-count').textContent = 'Enter valid dates to see availability';
    return;
  }
  const matches = SUITES.filter(suite => {
    return (activeFilter === 'All' || suite.type === activeFilter)
      && (!search.species || suite.species.includes(search.species))
      && (!search.weight || suite.maxWeight >= search.weight)
      && isSuiteFree(suite.id, search.checkin, search.checkout);
  });
  $('#results-count').textContent = `${matches.length} available ${matches.length === 1 ? 'suite' : 'suites'}`;
  $('#type-description').textContent = activeFilter === 'All' ? 'Explore all four suite types, each with their own thoughtful touches.' : SUITE_TYPES[activeFilter];
  $('#empty-results').hidden = matches.length > 0;
  $('#suite-grid').innerHTML = matches.map(suite => {
    const carer = carerFor(suite);
    return `<article class="suite-card">
      <div class="suite-photo"><img src="${escapeHtml(suite.image)}" alt="${escapeHtml(suite.alt)}"><span class="suite-type-tag">${escapeHtml(suite.type)}</span></div>
      <div class="suite-content"><div class="suite-title-row"><h3>${escapeHtml(suite.name)}</h3><span class="suite-price">${money(suite.rate)} <small>/ night</small></span></div>
      <p class="suite-description">${escapeHtml(suite.description)}</p>
      <div class="suite-specs"><span>${escapeHtml(suite.species.join(' & '))}</span><span>Up to ${suite.maxWeight} kg</span><span>${suite.sizeSqm} m²</span></div>
      <p class="suite-carer">Cared for by <strong>${escapeHtml(carer.firstName)}</strong></p>
      <div class="suite-bottom"><span class="availability">Available for selected dates</span><button type="button" class="card-button" data-book="${escapeHtml(suite.id)}">Choose suite</button></div></div>
    </article>`;
  }).join('');
}
function activateFilter(type) {
  activeFilter = type;
  $$('.filter-chip').forEach(button => {
    const active = button.dataset.filter === type;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  renderSuites();
}

// Keep availability tied to the dates and pet details currently visible in the form.
function applySearchFields() {
  const start = $('#search-checkin').value;
  const end = $('#search-checkout').value;
  const weightInput = $('#search-weight');
  const error = $('#search-error');
  const invalid = !start || !end || start < today() || nightsBetween(start, end) < 1 || !weightInput.validity.valid;
  if (invalid) {
    error.textContent = 'Please enter valid dates and, if supplied, a valid pet weight.';
    error.hidden = false;
    $('#suite-grid').hidden = true;
    $('#empty-results').hidden = true;
    $('#results-count').textContent = 'Enter valid dates to see availability';
    return false;
  }
  error.hidden = true;
  $('#suite-grid').hidden = false;
  search.checkin = start;
  search.checkout = end;
  search.species = $('#search-species').value;
  search.weight = Number(weightInput.value) || 0;
  renderSuites();
  return true;
}

function switchTab(tab) {
  if (!owner() && tab !== 'profile') {
    tab = 'profile';
    $('#account-notice').textContent = 'Create a profile before adding pets.';
  }
  $$('.tab').forEach(button => {
    const active = button.dataset.tab === tab;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
  });
  $$('.tab-panel').forEach(panel => { panel.hidden = panel.id !== `${tab}-panel`; });
  if (tab === 'pets') renderPets();
}
function fillOwnerForm() {
  const current = owner();
  const form = $('#owner-form');
  for (const field of ['firstName','lastName','phone','email']) form.elements[field].value = current?.[field] || '';
  $('#register-owner').hidden = !current;
  const welcome = $('#profile-welcome');
  welcome.hidden = !current;
  welcome.textContent = current ? `Welcome back, ${current.firstName}. You can update your local profile below.` : '';
}
function openAccount(tab = 'profile', message = '') {
  fillOwnerForm();
  $('#account-notice').textContent = message || 'Your details and bookings stay in this browser for this project demo.';
  switchTab(tab);
  openDialog($('#account-dialog'));
}
function renderPets() {
  const pets = petsForOwner();
  $('#pets-list').innerHTML = pets.length ? pets.map(pet => `<div class="pet-row"><span class="pet-avatar" aria-hidden="true">${pet.species === 'Cat' ? '🐈' : '🐕'}</span><span class="pet-info"><strong>${escapeHtml(pet.name)}</strong><small>${escapeHtml(pet.species)}, ${escapeHtml(pet.breed)}, ${escapeHtml(pet.gender)}, ${escapeHtml(pet.weight)} kg</small><small>Born ${escapeHtml(prettyDate(pet.birthDate))}</small></span><button type="button" class="pet-edit-button" data-book-pet="${escapeHtml(pet.id)}" aria-label="Book stay for ${escapeHtml(pet.name)}">Book stay</button><button type="button" class="pet-edit-button" data-edit-pet="${escapeHtml(pet.id)}" aria-label="Edit ${escapeHtml(pet.name)}">Edit</button></div>`).join('') : '<div class="empty-state">No pets added yet. Add your first companion to start booking.</div>';
}
function resetPetForm() {
  const form = $('#pet-form');
  editingPetId = null;
  form.reset();
  form.hidden = true;
  $('h3', form).textContent = 'Add a pet';
  $('button[type="submit"]', form).textContent = 'Save pet';
}
function editPet(petId) {
  const pet = petsForOwner().find(item => item.id === petId);
  if (!pet) { showToast('This pet could not be found.'); return; }
  const form = $('#pet-form');
  editingPetId = pet.id;
  for (const field of ['name','species','breed','birthDate','gender','weight']) form.elements[field].value = pet[field];
  $('h3', form).textContent = `Edit ${pet.name}`;
  $('button[type="submit"]', form).textContent = 'Save changes';
  form.hidden = false;
  form.elements.name.focus();
}

function openBooking(suiteId) {
  const suite = SUITES.find(item => item.id === suiteId);
  if (!suite) return;
  if (!owner()) {
    pendingSuiteId = suiteId;
    openAccount('profile', 'First, create a profile and add your pet to book this suite.');
    return;
  }
  if (!petsForOwner().length) {
    pendingSuiteId = suiteId;
    openAccount('pets', 'Add your pet before booking their suite.');
    $('#pet-form').hidden = false;
    return;
  }
  chosenSuiteId = suiteId;
  const carer = carerFor(suite);
  $('#selected-suite').innerHTML = `<strong>${escapeHtml(suite.name)} — ${escapeHtml(suite.type)}</strong><span>${money(suite.rate)} per night, up to ${suite.maxWeight} kg, cared for by ${escapeHtml(carer.firstName)}</span>`;
  const pets = petsForOwner();
  $('#booking-pet').innerHTML = pets.map(pet => `<option value="${escapeHtml(pet.id)}">${escapeHtml(pet.name)}, ${escapeHtml(pet.species)}, ${escapeHtml(pet.weight)} kg${isCompatible(suite, pet) ? '' : ' — not suitable for this suite'}</option>`).join('');
  const compatible = pets.filter(pet => isCompatible(suite, pet));
  const preferred = pets.find(pet => pet.id === preferredPetId);
  $('#booking-pet').value = preferred?.id || compatible[0]?.id || pets[0]?.id || '';
  $('#booking-checkin').min = today();
  $('#booking-checkout').min = addDays(today(), 1);
  $('#booking-checkin').value = search.checkin;
  $('#booking-checkout').value = search.checkout;
  $('#booking-services').innerHTML = SERVICES.map(service => `<label class="service-row"><span><strong>${escapeHtml(service.name)}</strong><small>${money(service.price)} per ${escapeHtml(service.unit)}</small></span><input aria-label="Number of ${escapeHtml(service.name)} services" type="number" name="${escapeHtml(service.id)}" min="0" step="1" value="0"></label>`).join('');
  $('#booking-error').hidden = true;
  updateBookingSummary();
  openDialog($('#booking-dialog'));
}
function getBookingDetails() {
  const suite = SUITES.find(item => item.id === chosenSuiteId);
  const pet = petsForOwner().find(item => item.id === $('#booking-pet').value);
  const checkin = $('#booking-checkin').value;
  const checkout = $('#booking-checkout').value;
  const nights = nightsBetween(checkin, checkout);
  const services = SERVICES.map(service => {
    const input = $(`[name="${service.id}"]`, $('#booking-services'));
    const quantity = Number(input?.value || 0);
    return { id:service.id, name:service.name, quantity, unitPrice:service.price, unit:service.unit };
  });
  let error = '';
  if (!suite || !pet || !isCompatible(suite, pet)) error = 'Choose a saved pet suitable for this suite, or choose another suite.';
  else if (!checkin || !checkout || checkin < today() || nights < 1) error = 'Choose valid dates: check-out must be after check-in.';
  else if (services.some(item => !Number.isSafeInteger(item.quantity) || item.quantity < 0)) error = 'Service quantities must be non-negative whole numbers.';
  else if (!isSuiteFree(suite.id, checkin, checkout)) error = 'This suite is already booked for some of those dates. Please choose another date or suite.';
  else if (!isPetFree(pet.id, checkin, checkout)) {
    const conflict = state.bookings.find(booking => booking.status === 'confirmed' && booking.petId === pet.id && overlaps(checkin, checkout, booking.checkin, booking.checkout));
    error = `${pet.name} already has a stay from ${prettyDate(conflict.checkin)} to ${prettyDate(conflict.checkout)}. Choose different dates.`;
  }
  const selectedServices = services.filter(item => item.quantity > 0);
  const extras = selectedServices.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const stay = nights > 0 && suite ? nights * suite.rate : 0;
  if (!error && (!Number.isSafeInteger(extras) || !Number.isSafeInteger(stay + extras))) error = 'The total is too large to calculate.';
  return { suite, pet, checkin, checkout, nights, services:selectedServices, stay, extras, total:stay + extras, error };
}
function updateBookingSummary() {
  const details = getBookingDetails();
  const error = $('#booking-error');
  error.hidden = !details.error;
  error.textContent = details.error;
  $('#confirm-booking').disabled = Boolean(details.error);
  const suite = details.suite;
  const pet = details.pet;
  const suitability = suite ? `This suite is suitable for ${suite.species.map(species => species.toLowerCase() + 's').join(' and ')} up to ${suite.maxWeight} kg.` : '';
  const reasons = [];
  if (suite && pet && !suite.species.includes(pet.species)) reasons.push(`${pet.name} is a ${pet.species.toLowerCase()}`);
  if (suite && pet && Number(pet.weight) > suite.maxWeight) reasons.push(`${pet.name} weighs ${pet.weight} kg`);
  $('#pet-compatibility').textContent = reasons.length ? `${suitability} ${reasons.join(' and ')}. Please choose a suitable suite.` : suitability;
  $('#find-suitable-suites').hidden = !suite || !pet || isCompatible(suite, pet);
  if (!details.suite) return;
  const nights = details.nights > 0 ? details.nights : 0;
  const extraLines = details.services.map(item => `<div class="summary-line"><span>${item.quantity} × ${escapeHtml(item.name)}</span><span>${money(item.quantity * item.unitPrice)}</span></div>`).join('');
  $('#booking-summary').innerHTML = `<div class="summary-line"><span>${nights} ${nights === 1 ? 'night' : 'nights'} × ${money(details.suite.rate)}</span><span>${money(details.stay)}</span></div>${extraLines}<div class="summary-line summary-total"><span>Estimated total</span><span>${money(details.total)}</span></div>`;
}
function confirmBooking(event) {
  event.preventDefault();
  syncState();
  const details = getBookingDetails();
  if (details.error) { updateBookingSummary(); renderSuites(); return; }
  const booking = {
    id:makeId('booking'), reference:`PAW-${Date.now().toString(36).slice(-6).toUpperCase()}`,
    ownerId:owner().id, petId:details.pet.id, suiteId:details.suite.id,
    checkin:details.checkin, checkout:details.checkout, nights:details.nights,
    nightlyRate:details.suite.rate, services:details.services, total:details.total, status:'confirmed'
  };
  state.bookings.push(booking);
  if (!saveState()) { state.bookings.pop(); return; }
  closeDialog($('#booking-dialog'));
  $('#success-message').textContent = `${details.pet.name} is booked into ${details.suite.name} for ${details.nights} ${details.nights === 1 ? 'night' : 'nights'}. Your demo reference is ${booking.reference}.`;
  renderSuites();
  openDialog($('#success-dialog'));
}

function init() {
  $('#current-year').textContent = new Date().getFullYear();
  $('#search-checkin').min = today(); $('#search-checkout').min = addDays(today(), 1);
  $('#search-checkin').value = search.checkin; $('#search-checkout').value = search.checkout;
  $('#pet-form').elements.birthDate.max = today();
  renderSuites();
  $('#mobile-menu-button').addEventListener('click', event => {
    const button = event.currentTarget;
    const isOpen = $('#primary-nav').classList.toggle('open');
    button.setAttribute('aria-expanded', String(isOpen));
    button.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
  });
  $$('#primary-nav a').forEach(link => link.addEventListener('click', () => { $('#primary-nav').classList.remove('open'); $('#mobile-menu-button').setAttribute('aria-expanded', 'false'); }));
  $('#search-form').addEventListener('submit', event => {
    event.preventDefault();
    if (!applySearchFields()) return;
    activateFilter('All');
    $('#suites').scrollIntoView({ behavior:'smooth' });
  });
  ['#search-checkin', '#search-checkout', '#search-species', '#search-weight'].forEach(selector => {
    $(selector).addEventListener('input', applySearchFields);
    $(selector).addEventListener('change', applySearchFields);
  });
  $$('.filter-chip').forEach(button => button.addEventListener('click', () => activateFilter(button.dataset.filter)));
  $('#clear-filters').addEventListener('click', () => { $('#search-species').value = ''; $('#search-weight').value = ''; if (applySearchFields()) activateFilter('All'); });
  $('#suite-grid').addEventListener('click', event => { const button = event.target.closest('[data-book]'); if (!button) return; const suiteId = button.dataset.book; if (applySearchFields()) openBooking(suiteId); });
  $$('.account-trigger').forEach(button => button.addEventListener('click', () => { pendingSuiteId = null; openAccount(button.dataset.accountTab || 'profile'); }));
  $$('.tab').forEach(button => button.addEventListener('click', () => switchTab(button.dataset.tab)));
  $$('.close-dialog').forEach(button => button.addEventListener('click', () => { const dialog = button.closest('dialog'); closeDialog(dialog); if (dialog.id === 'account-dialog') pendingSuiteId = null; }));
  $('#register-owner').addEventListener('click', () => {
    state.activeOwnerId = null;
    pendingSuiteId = null;
    preferredPetId = null;
    resetPetForm();
    fillOwnerForm();
    $('#account-notice').textContent = 'Enter your details to register or enter the email of an existing profile.';
    switchTab('profile');
    $('#owner-form').elements.firstName.focus();
  });
  $('#owner-form').elements.email.addEventListener('blur', event => {
    if (owner()) return;
    syncState();
    const match = state.owners.find(item => item.email.toLowerCase() === event.target.value.trim().toLowerCase());
    if (match) for (const field of ['firstName','lastName','phone','email']) $('#owner-form').elements[field].value = match[field];
  });
  $('#owner-form').addEventListener('submit', event => {
    event.preventDefault();
    const form = event.currentTarget;
    const details = Object.fromEntries(new FormData(form).entries());
    Object.keys(details).forEach(key => { details[key] = details[key].trim(); });
    if (Object.values(details).some(value => !value)) { showToast('Please complete all owner details.'); return; }
    syncState();
    const before = stateSnapshot();
    let current = owner();
    const match = state.owners.find(item => item.email.toLowerCase() === details.email.toLowerCase());
    if (current) {
      if (match && match.id !== current.id) { showToast('That email belongs to another profile.'); return; }
      Object.assign(current, details);
    } else if (match) {
      // Loading an existing email never overwrites the saved contact information.
      current = match;
    } else {
      current = { id:makeId('owner'), ...details };
      state.owners.push(current);
    }
    state.activeOwnerId = current.id;
    if (!saveState()) { state = before; return; }
    fillOwnerForm(); renderPets();
    if (pendingSuiteId && petsForOwner().length) {
      const suiteId = pendingSuiteId; pendingSuiteId = null; closeDialog($('#account-dialog')); openBooking(suiteId);
    } else {
      switchTab('pets');
      if (!petsForOwner().length) $('#pet-form').hidden = false;
      showToast(match && !before.activeOwnerId ? 'Existing profile loaded.' : 'Profile saved in this browser.');
    }
  });
  $('#pets-list').addEventListener('click', event => {
    const book = event.target.closest('[data-book-pet]');
    if (book) {
      syncState();
      const pet = petsForOwner().find(item => item.id === book.dataset.bookPet);
      if (!pet) { showToast('This pet could not be found.'); return; }
      preferredPetId = pet.id;
      $('#search-species').value = pet.species;
      $('#search-weight').value = pet.weight;
      closeDialog($('#account-dialog'));
      activateFilter('All');
      if (applySearchFields()) $('#suites').scrollIntoView({ behavior:'smooth' });
      else $('#find-a-stay').scrollIntoView({ behavior:'smooth' });
      return;
    }
    const edit = event.target.closest('[data-edit-pet]');
    if (edit) editPet(edit.dataset.editPet);
  });
  $('#add-pet-toggle').addEventListener('click', () => {
    if (!$('#pet-form').hidden) { resetPetForm(); return; }
    resetPetForm(); $('#pet-form').hidden = false; $('#pet-form').elements.name.focus();
  });
  $('#cancel-pet').addEventListener('click', resetPetForm);
  $('#pet-form').addEventListener('submit', event => {
    event.preventDefault();
    const form = event.currentTarget;
    const details = Object.fromEntries(new FormData(form).entries());
    details.name = details.name.trim(); details.breed = details.breed.trim(); details.gender = details.gender.trim(); details.weight = Number(details.weight);
    if (!details.name || !details.breed || !details.gender || !['Dog','Cat'].includes(details.species) || !details.birthDate || details.birthDate > today() || !Number.isFinite(details.weight) || details.weight <= 0) { showToast('Please check your pet details.'); return; }
    syncState();
    if (!owner()) { switchTab('profile'); return; }
    const before = stateSnapshot();
    if (editingPetId) {
      const pet = petsForOwner().find(item => item.id === editingPetId);
      if (!pet) { showToast('This pet could not be found.'); return; }
      Object.assign(pet, details);
    } else {
      state.pets.push({ id:makeId('pet'), ownerId:owner().id, ...details });
    }
    if (!saveState()) { state = before; return; }
    resetPetForm(); renderPets();
    if (pendingSuiteId) { const suiteId = pendingSuiteId; pendingSuiteId = null; closeDialog($('#account-dialog')); openBooking(suiteId); }
    else showToast('Pet saved in your profile.');
  });
  $('#booking-form').addEventListener('input', updateBookingSummary);
  $('#booking-form').addEventListener('change', updateBookingSummary);
  $('#booking-form').addEventListener('submit', confirmBooking);
  $('#find-suitable-suites').addEventListener('click', () => {
    const pet = petsForOwner().find(item => item.id === $('#booking-pet').value);
    if (!pet) return;
    preferredPetId = pet.id;
    const checkin = $('#booking-checkin').value;
    const checkout = $('#booking-checkout').value;
    if (checkin && checkout && checkin >= today() && nightsBetween(checkin, checkout) > 0) {
      $('#search-checkin').value = checkin;
      $('#search-checkout').value = checkout;
    }
    $('#search-species').value = pet.species;
    $('#search-weight').value = pet.weight;
    closeDialog($('#booking-dialog'));
    activeFilter = 'All';
    $$('.filter-chip').forEach(button => {
      const active = button.dataset.filter === 'All';
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (applySearchFields()) $('#suites').scrollIntoView({ behavior:'smooth' });
    else $('#find-a-stay').scrollIntoView({ behavior:'smooth' });
  });
  $('#booking-add-pet').addEventListener('click', () => { pendingSuiteId = chosenSuiteId; closeDialog($('#booking-dialog')); resetPetForm(); openAccount('pets', 'Add another pet to your profile.'); $('#pet-form').hidden = false; });
  window.addEventListener('storage', event => {
    if (event.key !== STORAGE_KEY) return;
    syncState();
    renderSuites();
    if ($('#account-dialog').open && !$('#pets-panel').hidden) renderPets();
    if ($('#booking-dialog').open) updateBookingSummary();
  });
}
init();
