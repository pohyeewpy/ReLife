document.addEventListener('DOMContentLoaded', () => {
  const categoryCheckboxes = document.querySelectorAll('.category-checkbox');
  const suggestionGroups = document.querySelectorAll('.suggestion-group');
  const noCategoryHint = document.getElementById('noCategoryHint');

  function syncSuggestions() {
    const selectedIds = new Set();
    categoryCheckboxes.forEach((cb) => {
      if (cb.checked) {
        selectedIds.add(cb.dataset.categoryId);
      }
    });

    suggestionGroups.forEach((group) => {
      const catId = group.dataset.forCategory;
      if (selectedIds.has(catId)) {
        group.classList.remove('hidden');
      } else {
        group.classList.add('hidden');
      }
    });

    if (noCategoryHint) {
      if (selectedIds.size === 0) {
        noCategoryHint.classList.remove('hidden');
      } else {
        noCategoryHint.classList.add('hidden');
      }
    }
  }

  categoryCheckboxes.forEach((cb) => {
    cb.addEventListener('change', syncSuggestions);
  });
  syncSuggestions();

  const requesterSelect = document.getElementById('requesterId');
  const customGroup = document.getElementById('customRequesterGroup');
  const locationInput = document.getElementById('location');

  if (requesterSelect) {
    requesterSelect.addEventListener('change', () => {
      const selectedOption = requesterSelect.options[requesterSelect.selectedIndex];
      if (requesterSelect.value === 'custom') {
        if (customGroup) customGroup.classList.remove('hidden');
        if (locationInput) locationInput.value = '';
      } else {
        if (customGroup) customGroup.classList.add('hidden');
        if (locationInput && selectedOption.dataset.location) {
          locationInput.value = selectedOption.dataset.location;
        }
      }
    });
  }
});
