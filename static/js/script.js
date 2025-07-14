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

    let allStopsData = []; // Stores the full list of all unique stops fetched from backend (/stops)
    let reachableDestinationsData = []; // Stores stops reachable from the CURRENTLY SELECTED origin
    let currentSelectedRouteData = null; // Stores data of the currently selected route option


    // --- UI Reset & Error Display Functions ---

    const resetUI = () => {
        console.log("Resetting UI state...");
        errorMessageDiv.style.display = 'none';
        distanceResultsSection.style.display = 'none'; // Hide distance section
        fareOptionsSection.style.display = 'none';     // Hide fare section
        calculatedDistanceDisplay.textContent = 'N/A';
        finalCostDisplay.textContent = 'N/A';
        nonAcBusRadio.checked = false; // Ensure neither is selected
        acBusRadio.checked = false;    // Ensure neither is selected
        currentSelectedRouteData = null; // Clear selected route data
        // Hide and clear autocomplete suggestions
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

    // --- Cost Calculation & Display Logic ---

    const updateCalculatedCost = () => {
        if (!currentSelectedRouteData) {
            finalCostDisplay.textContent = 'N/A';
            return;
        }

        let finalCost = 0;
        if (acBusRadio.checked) {
            finalCost = currentSelectedRouteData.ac_cost;
        } else if (nonAcBusRadio.checked) { // Only calculate if non-AC is checked
            finalCost = currentSelectedRouteData.non_ac_cost;
        } else {
            finalCostDisplay.textContent = 'N/A'; // If neither is checked
            return;
        }
        finalCostDisplay.textContent = `${finalCost.toFixed(2)}`;
    };

    // Event listeners for radio buttons
    nonAcBusRadio.addEventListener('change', updateCalculatedCost);
    acBusRadio.addEventListener('change', updateCalculatedCost);

    // --- Autocomplete Core Logic ---

    function createSuggestions(inputElement, suggestionsDiv, stopsList) {
        // console.log("createSuggestions called for:", inputElement.id, "value:", inputElement.value);
        suggestionsDiv.innerHTML = ''; // Clear previous suggestions
        const inputValue = inputElement.value.toLowerCase().trim();

        if (inputValue.length === 0) {
            suggestionsDiv.style.display = 'none';
            inputElement.classList.remove('suggestions-open');
            return;
        }

        const filteredStops = stopsList.filter(stop => 
            stop.toLowerCase().includes(inputValue) || 
            stop.replace(/-/g, ' ').toLowerCase().includes(inputValue) // Check with spaces too
        ).slice(0, 10); // Limit to 10 suggestions

        if (filteredStops.length === 0) {
            suggestionsDiv.style.display = 'none';
            inputElement.classList.remove('suggestions-open');
            return;
        }

        // console.log("Filtered stops:", filteredStops);
        filteredStops.forEach(stop => {
            const suggestionItem = document.createElement('div');
            suggestionItem.classList.add('autocomplete-suggestion-item');
            suggestionItem.textContent = stop.replace(/-/g, ' '); // Display with spaces for user
            suggestionItem.dataset.value = stop; // Store normalized value for backend

            suggestionItem.addEventListener('mousedown', (e) => { // Use mousedown to prevent blur from firing first
                e.preventDefault(); // Prevent input from losing focus immediately
                inputElement.value = suggestionItem.textContent; // Set display text in input
                inputElement.dataset.normalizedValue = suggestionItem.dataset.value; // Store hidden normalized value
                suggestionsDiv.style.display = 'none'; // Hide suggestions
                inputElement.classList.remove('suggestions-open');
                console.log("Suggestion clicked:", suggestionItem.textContent);
                // No automatic submission here; user still clicks calculate button
            });
            suggestionsDiv.appendChild(suggestionItem);
        });

        suggestionsDiv.style.display = 'block'; // Show suggestions
        inputElement.classList.add('suggestions-open');
        // console.log("Suggestions displayed.");
    }

    // Helper normalization function for JavaScript (must match Python's logic)
    function normalize_place_name_js(name) {
        if (typeof name !== 'string') {
            return "";
        }
        let normalized = name.trim();
        normalized = normalized.replace(/[\(\)\[\]\{\}]/g, '');
        normalized = normalized.replace(/[\/\\]/g, '-');
        normalized = normalized.replace(/\s+/g, '-'); // Replace all whitespace with single hyphen
        normalized = normalized.replace(/[,.;:]/g, '');
        
        if (normalized.toLowerCase() === 'nan') {
            return "__INVALID_STOP__"; // Treat 'Nan' as an invalid stop
        }
        // Capitalize each word (Title Case)
        return normalized.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('-');
    }

    // --- Wire up Autocomplete to Inputs ---
    
    // Attach input event listeners
    originInput.addEventListener('input', () => {
        resetUI(); // Reset UI on new input
        // When origin changes, destination suggestions need to be refiltered
        destinationInput.value = ''; // Clear destination input
        delete destinationInput.dataset.normalizedValue; // Clear its normalized value
        reachableDestinationsData = []; // Clear current reachable data
        destinationSuggestionsDiv.style.display = 'none'; // Hide destination suggestions
        destinationInput.classList.remove('suggestions-open');

        createSuggestions(originInput, originSuggestionsDiv, allStopsData);
    });

    destinationInput.addEventListener('input', () => {
        resetUI(); // Reset UI on new input
        createSuggestions(destinationInput, destinationSuggestionsDiv, reachableDestinationsData.length > 0 ? reachableDestinationsData : allStopsData);
        // If an origin is selected, use reachableDestinationsData, otherwise use allStopsData
    });

    // Handle focus to show suggestions
    originInput.addEventListener('focus', () => {
        createSuggestions(originInput, originSuggestionsDiv, allStopsData);
    });
    destinationInput.addEventListener('focus', () => {
        // If an origin is already selected, only show reachable stops on focus
        createSuggestions(destinationInput, destinationSuggestionsDiv, reachableDestinationsData.length > 0 ? reachableDestinationsData : allStopsData);
    });

    // Event listener for when origin input loses focus (or selection made by clicking suggestion)
    originInput.addEventListener('blur', async () => {
        // Use a timeout to allow mousedown event on suggestion to fire first
        setTimeout(async () => {
            originSuggestionsDiv.style.display = 'none'; // Hide suggestions
            originInput.classList.remove('suggestions-open');

            let selectedOrigin = originInput.dataset.normalizedValue || normalize_place_name_js(originInput.value);
            
            // Validate the origin after blur
            if (allStopsData.includes(selectedOrigin) && selectedOrigin !== '__INVALID_STOP__') {
                console.log("Origin selected/validated:", selectedOrigin);
                // Fetch reachable destinations from this valid origin
                await fetchReachableDestinations(selectedOrigin);
            } else {
                displayError("Please select a valid Origin from the suggestions.");
                originInput.value = ''; // Clear invalid origin input
                delete originInput.dataset.normalizedValue;
                reachableDestinationsData = []; // Clear reachable data if origin is invalid
                destinationInput.value = ''; // Clear destination input
                delete destinationInput.dataset.normalizedValue;
                resetUI(); // Reset other UI elements
            }
        }, 100);
    });

    // Handle destination blur (optional, mainly for hiding suggestions)
    destinationInput.addEventListener('blur', () => {
        setTimeout(() => {
            destinationSuggestionsDiv.style.display = 'none';
            destinationInput.classList.remove('suggestions-open');
        }, 100);
    });


    // General click handler to hide suggestions if clicking outside inputs/suggestions
    document.addEventListener('click', (event) => {
        if (!event.target.closest('.form-group')) { // If click is outside any form-group (input/suggestions)
            originSuggestionsDiv.style.display = 'none';
            destinationSuggestionsDiv.style.display = 'none';
            originInput.classList.remove('suggestions-open');
            destinationInput.classList.remove('suggestions-open');
        }
    });

    // --- Keyboard Navigation for Autocomplete ---
    // (This part remains the same as provided in previous version)
    function setupKeyboardNavigation(inputElement, suggestionsDiv) {
        let selectedItemIndex = -1;

        inputElement.addEventListener('keydown', (e) => {
            const items = suggestionsDiv.querySelectorAll('.autocomplete-suggestion-item');
            if (items.length === 0) return;

            if (e.key === 'ArrowDown') {
                e.preventDefault(); // Prevent cursor moving in input
                selectedItemIndex = (selectedItemIndex + 1) % items.length;
                highlightSuggestion(items, selectedItemIndex);
                items[selectedItemIndex].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            } else if (e.key === 'ArrowUp') {
                e.preventDefault(); // Prevent cursor moving in input
                selectedItemIndex = (selectedItemIndex - 1 + items.length) % items.length;
                highlightSuggestion(items, selectedItemIndex);
                items[selectedItemIndex].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            } else if (e.key === 'Enter') {
                if (selectedItemIndex > -1) {
                    e.preventDefault(); // Prevent form submission
                    items[selectedItemIndex].click(); // Simulate click on highlighted item
                } else if (inputElement.value.trim().length > 0 && suggestionsDiv.style.display === 'block' && items.length > 0) {
                    e.preventDefault(); // Prevent form submission
                    items[0].click(); // If no item highlighted but suggestions are open, select the first one
                }
            } else if (e.key === 'Escape') {
                suggestionsDiv.style.display = 'none';
                inputElement.classList.remove('suggestions-open');
                selectedItemIndex = -1;
            }
        });

        // Helper to add/remove highlight class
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

    // Attach keyboard navigation to both inputs
    setupKeyboardNavigation(originInput, originSuggestionsDiv);
    setupKeyboardNavigation(destinationInput, destinationSuggestionsDiv);


    // --- Fetch All Stops for Autocomplete ---

    async function fetchAllStops() {
        try {
            console.log("Fetching all stops from /stops endpoint...");
            const response = await fetch('/stops');
            if (!response.ok) {
                throw new Error('Could not fetch stops list from server. Status: ' + response.status);
            }
            const stops = await response.json();
            allStopsData = stops; // Store the fetched stops globally for autocomplete
            console.log('All stops fetched successfully for autocomplete. Total:', allStopsData.length);
        } catch (error) {
            console.error('Error fetching stops for autocomplete:', error);
            displayError('Failed to load bus stops for selection. Please refresh the page. Check server console for /stops errors.');
        }
    }

    // NEW FUNCTION: Fetch reachable destinations based on origin
    async function fetchReachableDestinations(originStop) {
        try {
            console.log(`Fetching reachable destinations for origin: ${originStop}...`);
            const response = await fetch(`/reachable_destinations?origin=${encodeURIComponent(originStop)}`);
            if (!response.ok) {
                throw new Error('Could not fetch reachable destinations. Status: ' + response.status);
            }
            const reachableStops = await response.json();
            reachableDestinationsData = reachableStops; // Update the list of reachable destinations
            console.log(`Found ${reachableDestinationsData.length} reachable destinations from ${originStop}.`);
            
            // Re-trigger suggestions for destination input with the new filtered list
            createSuggestions(destinationInput, destinationSuggestionsDiv, reachableDestinationsData);

            // If current destination is no longer reachable, clear it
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


    // Call fetchAllStops when the selection page loads
    if (window.location.pathname === '/selection') {
        fetchAllStops();
    }

    // --- Form Submission (Calculate Distance) ---

    travelForm.addEventListener('submit', async function(event) {
        event.preventDefault(); // Prevent default form submission

        resetUI(); // Reset UI state for new calculation

        // Get the value to send to backend: use normalizedValue from dataset if suggestion was clicked,
        // otherwise, use the raw input.value and normalize it here.
        let originValue = originInput.dataset.normalizedValue;
        let destinationValue = destinationInput.dataset.normalizedValue;

        // If user typed without clicking a suggestion, normalize the raw input value
        if (!originValue) {
            originValue = normalize_place_name_js(originInput.value);
        }
        if (!destinationValue) {
            destinationValue = normalize_place_name_js(destinationInput.value);
        }

        console.log("Submitting with Origin:", originValue, "Destination:", destinationValue);


        // Final validation against the fetched allStopsData
        // Now, for destination, validate against reachableDestinationsData if origin is valid.
        if (!allStopsData.includes(originValue) || originValue === '__INVALID_STOP__') {
            displayError("Please select a valid Origin from the suggestions.");
            return;
        }

        // Validate destination against the filtered list if origin is valid
        if (!reachableDestinationsData.includes(destinationValue) || destinationValue === '__INVALID_STOP__') {
            displayError(`Please select a valid Destination that is reachable from ${originInput.value.replace(/-/g, ' ')}.`);
            return;
        }
        
        // Remove dataset.normalizedValue after successful validation to ensure clean state for next input
        delete originInput.dataset.normalizedValue;
        delete destinationInput.dataset.normalizedValue; // Corrected: was `dataset.dataset.normalizedValue`


        // Show loader and disable button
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

            // --- Handle successful response with routes found ---
            if (data.routes_found && data.routes_found.length > 0) {
                // For simplicity, we'll take the data from the first found route
                currentSelectedRouteData = data.routes_found[0]; 
                
                calculatedDistanceDisplay.textContent = `${currentSelectedRouteData.distance}`; // Display distance
                distanceResultsSection.style.display = 'block'; // Show distance section

            } else {
                displayError("No direct bus routes found between these two selected places.");
            }

        } catch (error) {
            console.error('Network or unexpected error:', error);
            displayError('Could not connect to the server or an unexpected error occurred. Please try again.');
        } finally {
            // Hide loader and re-enable button
            loader.style.display = 'none';
            calculateBtn.disabled = false;
            calculateBtn.classList.remove('calculating');
            calculateBtn.textContent = 'Calculate Distance';
        }
    });

    // --- "Know Bus Fare" Button Logic ---
    showFareBtn.addEventListener('click', () => {
        if (currentSelectedRouteData) {
            fareOptionsSection.style.display = 'block'; // Show fare selection section
            nonAcBusRadio.checked = false; // Ensure neither is selected
            acBusRadio.checked = false;    // Ensure neither is selected
            finalCostDisplay.textContent = 'N/A'; // Reset total cost display until user makes a choice
        } else {
            displayError("Please calculate distance first by selecting valid places.");
        }
    });
});