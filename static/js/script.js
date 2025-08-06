document.addEventListener('DOMContentLoaded', () => {
    // --- Get DOM Elements ---
    const travelForm = document.getElementById('travel-form');
    const originInput = document.getElementById('origin-input');
    const destinationInput = document.getElementById('destination-input');
    const originSuggestionsDiv = document.getElementById('origin-suggestions');
    const destinationSuggestionsDiv = document.getElementById('destination-suggestions');

    const calculateBtn = document.getElementById('calculate-btn');
    const loader = document.getElementById('loader');
    const errorMessageDiv = document.getElementById('error-message');
    
    const distanceResultsSection = document.getElementById('distance-results');
    const calculatedDistanceDisplay = document.getElementById('calculated-distance-display');
    const showFareBtn = document.getElementById('show-fare-btn');

    const fareOptionsSection = document.getElementById('fare-options');
    const nonAcBusRadio = document.getElementById('non_ac_bus_radio');
    const acBusRadio = document.getElementById('ac_bus_radio');
    const finalCostDisplay = document.getElementById('final-cost-display');

    let allStopsData = []; 
    let reachableDestinationsData = []; 
    let currentSelectedRouteData = null; 




    const resetUI = () => {
        console.log("Resetting UI state...");
        errorMessageDiv.style.display = 'none';
        distanceResultsSection.style.display = 'none'; 
        fareOptionsSection.style.display = 'none';     
        calculatedDistanceDisplay.textContent = 'N/A';
        finalCostDisplay.textContent = 'N/A';
        nonAcBusRadio.checked = false; 
        acBusRadio.checked = false;   
        currentSelectedRouteData = null; 
        originSuggestionsDiv.style.display = 'none';
        destinationSuggestionsDiv.style.display = 'none';
        originInput.classList.remove('suggestions-open');
        destinationInput.classList.remove('suggestions-open');
    };

    const displayError = (message) => {
        console.error("Displaying error:", message);
        errorMessageDiv.textContent = message;
        errorMessageDiv.style.display = 'block';
    };

    const updateCalculatedCost = () => {
        if (!currentSelectedRouteData) {
            finalCostDisplay.textContent = 'N/A';
            return;
        }

        let finalCost = 0;
        if (acBusRadio.checked) {
            finalCost = currentSelectedRouteData.ac_cost;
        } else if (nonAcBusRadio.checked) { 
            finalCost = currentSelectedRouteData.non_ac_cost;
        } else {
            finalCostDisplay.textContent = 'N/A'; 
            return;
        }
        finalCostDisplay.textContent = `${finalCost.toFixed(2)}`;
    };

    nonAcBusRadio.addEventListener('change', updateCalculatedCost);
    acBusRadio.addEventListener('change', updateCalculatedCost);


    function createSuggestions(inputElement, suggestionsDiv, stopsList) {
       
        suggestionsDiv.innerHTML = '';
        const inputValue = inputElement.value.toLowerCase().trim();

        if (inputValue.length === 0) {
            suggestionsDiv.style.display = 'none';
            inputElement.classList.remove('suggestions-open');
            return;
        }

        const filteredStops = stopsList.filter(stop => 
            stop.toLowerCase().includes(inputValue) || 
            stop.replace(/-/g, ' ').toLowerCase().includes(inputValue) 
        ).slice(0, 10); 

        if (filteredStops.length === 0) {
            suggestionsDiv.style.display = 'none';
            inputElement.classList.remove('suggestions-open');
            return;
        }

        filteredStops.forEach(stop => {
            const suggestionItem = document.createElement('div');
            suggestionItem.classList.add('autocomplete-suggestion-item');
            suggestionItem.textContent = stop.replace(/-/g, ' '); 
            suggestionItem.dataset.value = stop; 

            suggestionItem.addEventListener('mousedown', (e) => { 
                e.preventDefault(); 
                inputElement.value = suggestionItem.textContent; 
                inputElement.dataset.normalizedValue = suggestionItem.dataset.value; 
                suggestionsDiv.style.display = 'none'; 
                inputElement.classList.remove('suggestions-open');
                console.log("Suggestion clicked:", suggestionItem.textContent);

            });
            suggestionsDiv.appendChild(suggestionItem);
        });

        suggestionsDiv.style.display = 'block'; 
        inputElement.classList.add('suggestions-open');
    }

    function normalize_place_name_js(name) {
        if (typeof name !== 'string') {
            return "";
        }
        let normalized = name.trim();
        normalized = normalized.replace(/[\(\)\[\]\{\}]/g, '');
        normalized = normalized.replace(/[\/\\]/g, '-');
        normalized = normalized.replace(/\s+/g, '-'); 
        normalized = normalized.replace(/[,.;:]/g, '');
        
        if (normalized.toLowerCase() === 'nan') {
            return "__INVALID_STOP__"; 
        }

        return normalized.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('-');
    }

    originInput.addEventListener('input', () => {
        resetUI();
        
        destinationInput.value = ''; 
        delete destinationInput.dataset.normalizedValue; 
        reachableDestinationsData = []; 
        destinationSuggestionsDiv.style.display = 'none'; 
        destinationInput.classList.remove('suggestions-open');

        createSuggestions(originInput, originSuggestionsDiv, allStopsData);
    });

    destinationInput.addEventListener('input', () => {
        resetUI(); 
        createSuggestions(destinationInput, destinationSuggestionsDiv, reachableDestinationsData.length > 0 ? reachableDestinationsData : allStopsData);
       
    });

    originInput.addEventListener('focus', () => {
        createSuggestions(originInput, originSuggestionsDiv, allStopsData);
    });
    destinationInput.addEventListener('focus', () => {

        createSuggestions(destinationInput, destinationSuggestionsDiv, reachableDestinationsData.length > 0 ? reachableDestinationsData : allStopsData);
    });

    
    originInput.addEventListener('blur', async () => {
       
        setTimeout(async () => {
            originSuggestionsDiv.style.display = 'none'; 
            originInput.classList.remove('suggestions-open');

            let selectedOrigin = originInput.dataset.normalizedValue || normalize_place_name_js(originInput.value);
            
            if (allStopsData.includes(selectedOrigin) && selectedOrigin !== '__INVALID_STOP__') {
                console.log("Origin selected/validated:", selectedOrigin);
                await fetchReachableDestinations(selectedOrigin);
            } else {
                displayError("Please select a valid Origin from the suggestions.");
                originInput.value = ''; 
                delete originInput.dataset.normalizedValue;
                reachableDestinationsData = []; 
                destinationInput.value = ''; 
                delete destinationInput.dataset.normalizedValue;
                resetUI(); 
            }
        }, 100);
    });

    destinationInput.addEventListener('blur', () => {
        setTimeout(() => {
            destinationSuggestionsDiv.style.display = 'none';
            destinationInput.classList.remove('suggestions-open');
        }, 100);
    });

    document.addEventListener('click', (event) => {
        if (!event.target.closest('.form-group')) { 
            originSuggestionsDiv.style.display = 'none';
            destinationSuggestionsDiv.style.display = 'none';
            originInput.classList.remove('suggestions-open');
            destinationInput.classList.remove('suggestions-open');
        }
    });

    function setupKeyboardNavigation(inputElement, suggestionsDiv) {
        let selectedItemIndex = -1;

        inputElement.addEventListener('keydown', (e) => {
            const items = suggestionsDiv.querySelectorAll('.autocomplete-suggestion-item');
            if (items.length === 0) return;

            if (e.key === 'ArrowDown') {
                e.preventDefault(); 
                selectedItemIndex = (selectedItemIndex + 1) % items.length;
                highlightSuggestion(items, selectedItemIndex);
                items[selectedItemIndex].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            } else if (e.key === 'ArrowUp') {
                e.preventDefault(); 
                selectedItemIndex = (selectedItemIndex - 1 + items.length) % items.length;
                highlightSuggestion(items, selectedItemIndex);
                items[selectedItemIndex].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            } else if (e.key === 'Enter') {
                if (selectedItemIndex > -1) {
                    e.preventDefault(); 
                    items[selectedItemIndex].click(); 
                } else if (inputElement.value.trim().length > 0 && suggestionsDiv.style.display === 'block' && items.length > 0) {
                    e.preventDefault(); 
                    items[0].click(); 
                }
            } else if (e.key === 'Escape') {
                suggestionsDiv.style.display = 'none';
                inputElement.classList.remove('suggestions-open');
                selectedItemIndex = -1;
            }
        });

        function highlightSuggestion(items, index) {
            items.forEach((item, idx) => {
                if (idx === index) {
                    item.classList.add('selected');
                } else {
                    item.classList.remove('selected');
                }
            });
        }
    }

    setupKeyboardNavigation(originInput, originSuggestionsDiv);
    setupKeyboardNavigation(destinationInput, destinationSuggestionsDiv);


    async function fetchAllStops() {
        try {
            console.log("Fetching all stops from /stops endpoint...");
            const response = await fetch('/stops');
            if (!response.ok) {
                throw new Error('Could not fetch stops list from server. Status: ' + response.status);
            }
            const stops = await response.json();
            allStopsData = stops; 
            console.log('All stops fetched successfully for autocomplete. Total:', allStopsData.length);
        } catch (error) {
            console.error('Error fetching stops for autocomplete:', error);
            displayError('Failed to load bus stops for selection. Please refresh the page. Check server console for /stops errors.');
        }
    }

    async function fetchReachableDestinations(originStop) {
        try {
            console.log(`Fetching reachable destinations for origin: ${originStop}...`);
            const response = await fetch(`/reachable_destinations?origin=${encodeURIComponent(originStop)}`);
            if (!response.ok) {
                throw new Error('Could not fetch reachable destinations. Status: ' + response.status);
            }
            const reachableStops = await response.json();
            reachableDestinationsData = reachableStops; 
            console.log(`Found ${reachableDestinationsData.length} reachable destinations from ${originStop}.`);

            createSuggestions(destinationInput, destinationSuggestionsDiv, reachableDestinationsData);

            let currentDestValue = destinationInput.dataset.normalizedValue || normalize_place_name_js(destinationInput.value);
            if (currentDestValue && !reachableDestinationsData.includes(currentDestValue)) {
                destinationInput.value = '';
                delete destinationInput.dataset.normalizedValue;
                console.log("Cleared destination as it's no longer reachable from selected origin.");
            }

        } catch (error) {
            console.error('Error fetching reachable destinations:', error);
            displayError(`Failed to load reachable destinations for ${originStop}.`);
        }
    }

    if (window.location.pathname === '/selection') {
        fetchAllStops();
    }


    travelForm.addEventListener('submit', async function(event) {
        event.preventDefault(); 

        resetUI(); 

        let originValue = originInput.dataset.normalizedValue;
        let destinationValue = destinationInput.dataset.normalizedValue;

        if (!originValue) {
            originValue = normalize_place_name_js(originInput.value);
        }
        if (!destinationValue) {
            destinationValue = normalize_place_name_js(destinationInput.value);
        }

        console.log("Submitting with Origin:", originValue, "Destination:", destinationValue);

        if (!allStopsData.includes(originValue) || originValue === '__INVALID_STOP__') {
            displayError("Please select a valid Origin from the suggestions.");
            return;
        }

        if (!reachableDestinationsData.includes(destinationValue) || destinationValue === '__INVALID_STOP__') {
            displayError(`Please select a valid Destination that is reachable from ${originInput.value.replace(/-/g, ' ')}.`);
            return;
        }
        
    
        delete originInput.dataset.normalizedValue;
        delete destinationInput.dataset.normalizedValue; 

        loader.style.display = 'inline-block';
        calculateBtn.disabled = true;
        calculateBtn.classList.add('calculating');
        calculateBtn.textContent = 'Calculating Distance...';


        try {
            const response = await fetch('/calculate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ origin: originValue, destination: destinationValue }), // Send the validated normalized names
            });

            const data = await response.json();

            if (!response.ok) {
                displayError(data.error || 'An unexpected error occurred on the server.');
                return;
            }
            if (data.routes_found && data.routes_found.length > 0) {

                currentSelectedRouteData = data.routes_found[0]; 
                
                calculatedDistanceDisplay.textContent = `${currentSelectedRouteData.distance}`; // Display distance
                distanceResultsSection.style.display = 'block'; 

            } else {
                displayError("No direct bus routes found between these two selected places.");
            }

        } catch (error) {
            console.error('Network or unexpected error:', error);
            displayError('Could not connect to the server or an unexpected error occurred. Please try again.');
        } finally {
            loader.style.display = 'none';
            calculateBtn.disabled = false;
            calculateBtn.classList.remove('calculating');
            calculateBtn.textContent = 'Calculate Distance';
        }
    });

    showFareBtn.addEventListener('click', () => {
        if (currentSelectedRouteData) {
            fareOptionsSection.style.display = 'block'; 
            nonAcBusRadio.checked = false; 
            acBusRadio.checked = false;    
            finalCostDisplay.textContent = 'N/A'; 
        } else {
            displayError("Please calculate distance first by selecting valid places.");
        }
    });
});