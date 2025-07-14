from flask import Flask, request, jsonify, render_template
import json
import os
import re
import pandas as pd # Import pandas for pd.isna (used in clean_and_float)

# Initialize Flask app, telling it where to find static files (CSS/JS)
app = Flask(__name__, static_folder='static')

# --- Global Data Storage for Bus Routes ---
all_bus_routes = []
json_data_path = "bus_routes_data.json" # Path to your JSON data file

# --- Helper Function: Normalizes place names for consistent lookup ---
def normalize_place_name(name):
    """
    Normalizes place names by stripping whitespace, replacing specific punctuation
    and spaces with hyphens, and converting to Title Case.
    This function must be consistent with the normalization used during JSON data generation.
    """
    if not isinstance(name, str):
        return ""
    
    normalized = name.strip()
    normalized = normalized.replace('\r', '') # Remove carriage returns that might be in PDF text extraction
    normalized = re.sub(r'[(\)\[\]\{\}]', '', normalized) # Remove various parentheses
    normalized = re.sub(r'[/\\]', '-', normalized) # Replace slashes with hyphens
    normalized = re.sub(r'[,\.;:]', '', normalized) # Remove commas, semicolons, dots, colons
    normalized = re.sub(r'\s+', '-', normalized) # Replace multiple spaces with a single hyphen
    
    # After all normalization, ensure 'Nan' string (from pandas NaN) doesn't remain as a valid stop
    if normalized.lower() == 'nan':
        return "__INVALID_STOP__" # Return a distinct marker for invalid stops
    
    return normalized.title() # Convert to Title Case

# Attempt to load bus route data from the JSON file at application startup
try:
    # Check if the JSON file exists
    if os.path.exists(json_data_path):
        with open(json_data_path, "r", encoding="utf-8") as f:
            loaded_routes = json.load(f)
        
        # JSON deserializes tuple keys in fare_matrix as strings.
        # We need to convert them back to actual Python tuples for efficient lookup.
        for route in loaded_routes:
            if 'fare_matrix' in route and isinstance(route['fare_matrix'], dict):
                converted_fare_matrix = {}
                for key_str, value in route['fare_matrix'].items():
                    # Pattern to match tuple string like "('Stop1', 'Stop2')"
                    # Note: We use eval() here to convert the string representation of a tuple back to a tuple object.
                    # This is generally safe if you trust the source of your JSON keys (which you do here, as you generated it).
                    try:
                        parsed_key = eval(key_str) 
                        if isinstance(parsed_key, tuple) and len(parsed_key) == 2:
                            # Ensure 'Nan' strings are not treated as valid stops when converting back
                            stop1, stop2 = parsed_key
                            if stop1.lower() == 'nan' or stop2.lower() == 'nan':
                                continue # Skip this entry if it contains 'Nan' as a stop name
                            
                            # Ensure the value itself is not NaN if it slipped through parsing
                            if isinstance(value, list) and len(value) == 2:
                                if pd.isna(value[0]) or str(value[0]).lower() == 'nan': value[0] = 0.0
                                if pd.isna(value[1]) or str(value[1]).lower() == 'nan': value[1] = 0.0
                            elif pd.isna(value) or str(value).lower() == 'nan': # If value is single NaN
                                value = [0.0, 0.0] # Default to [0.0, 0.0]

                            converted_fare_matrix[parsed_key] = value # Store with actual tuple as key
                        else:
                            print(f"Warning: fare_matrix key '{key_str}' not a valid tuple format after eval(). Skipping.")
                    except (SyntaxError, NameError):
                        print(f"Warning: Could not eval fare_matrix key '{key_str}'. Skipping.")
                        
                route['fare_matrix'] = converted_fare_matrix
            else:
                # Ensure fare_matrix is always a dictionary, even if empty
                route['fare_matrix'] = {}
            
            # Ensure stops_data is always a dictionary and filter out 'Nan' stops
            if 'stops_data' not in route or not isinstance(route['stops_data'], dict):
                route['stops_data'] = {}
            else:
                route['stops_data'] = {k: v for k, v in route['stops_data'].items() if k.lower() != 'nan'}


        all_bus_routes = loaded_routes
        print(f"Loaded {len(all_bus_routes)} routes from {json_data_path} successfully.")
    else:
        print(f"Error: {json_data_path} not found. Please ensure it's in the same directory as app.py.")
        print("The application will run without any route data. Please check data preparation step.")
except json.JSONDecodeError:
    print(f"Error: Could not decode {json_data_path}. Check file integrity (it might be malformed JSON).")
    print("The application will run without any route data. Please check data preparation step.")
except Exception as e:
    print(f"An unexpected error occurred while loading data: {e}")
    # Print the full traceback for unexpected errors during loading
    import traceback
    traceback.print_exc()
    print("The application will run without any route data. Please check data preparation step.")

# --- Global list of all unique, normalized stops for frontend dropdowns ---
all_unique_stops = set()
for route in all_bus_routes:
    if 'stops_data' in route:
        # Ensure stop_name is a string and not '__INVALID_STOP__' before adding to the set
        for stop_name in route['stops_data'].keys():
            if stop_name != '__INVALID_STOP__': # Filter out the invalid marker
                all_unique_stops.add(str(stop_name))


# Convert set to a sorted list for consistent display in frontend dropdowns
sorted_unique_stops = sorted(list(all_unique_stops))
print(f"Collected {len(sorted_unique_stops)} unique stops.")


# --- Constants ---
AC_BUS_INCREASE = 80.0 # BDT (fixed increase for AC bus fare)


# --- Flask Routes ---

@app.route('/')
def welcome():
    """Renders the welcome page."""
    return render_template('index.html') # This is your new welcome page

@app.route('/selection')
def selection_page():
    """Renders the main selection and calculation page."""
    return render_template('selection.html') # This is your new calculator page

@app.route('/stops', methods=['GET'])
def get_stops():
    """
    API endpoint to provide the list of all unique, sorted bus stops to the frontend.
    This populates the origin and destination dropdowns.
    """
    # The sorted_unique_stops already filters '__INVALID_STOP__', so just jsonify it
    return jsonify(sorted_unique_stops)


# NEW ENDPOINT: Get reachable destinations from a given origin
@app.route('/reachable_destinations', methods=['GET'])
def get_reachable_destinations():
    origin_param = request.args.get('origin') # Get origin from query parameter
    if not origin_param:
        return jsonify({"error": "Origin parameter is required."}), 400

    origin_norm = normalize_place_name(origin_param)
    
    if origin_norm == "__INVALID_STOP__":
        return jsonify([]), 200 # Return empty list if origin is invalid

    reachable_stops = set()

    for route in all_bus_routes:
        stops_data = route.get("stops_data", {})
        fare_matrix = route.get("fare_matrix", {})

        if origin_norm in stops_data: # If origin is on this route
            for fare_key_tup, value in fare_matrix.items():
                # Check if this fare entry's origin matches our selected origin
                if isinstance(fare_key_tup, tuple) and fare_key_tup[0] == origin_norm:
                    # And if the destination is valid and on this route
                    dest_norm = fare_key_tup[1]
                    if dest_norm != '__INVALID_STOP__' and dest_norm in stops_data:
                        reachable_stops.add(dest_norm)
                # Also check reverse direction where selected origin is the destination
                elif isinstance(fare_key_tup, tuple) and fare_key_tup[1] == origin_norm:
                    source_norm = fare_key_tup[0]
                    if source_norm != '__INVALID_STOP__' and source_norm in stops_data:
                        reachable_stops.add(source_norm)
                        
    # Sort the reachable stops alphabetically
    sorted_reachable_stops = sorted(list(reachable_stops))
    print(f"Reachable stops from '{origin_norm}': {sorted_reachable_stops}")
    return jsonify(sorted_reachable_stops)


@app.route('/calculate', methods=['POST'])
def calculate():
    """
    API endpoint to calculate distance and costs between selected origin and destination.
    Expects JSON input with 'origin' and 'destination' keys.
    """
    data = request.json
    origin_input = data.get('origin')
    destination_input = data.get('destination')

    print(f"\n--- Calculate Request ---")
    print(f"Received raw origin: '{origin_input}', raw destination: '{destination_input}'")

    origin_norm = normalize_place_name(origin_input)
    destination_norm = normalize_place_name(destination_input)

    if not origin_norm or not destination_norm:
        print(f"  Normalized input resulted in empty stop: '{origin_norm}' or '{destination_norm}'")
        return jsonify({"error": "Invalid origin or destination selected."}), 400


    print(f"Normalized origin: '{origin_norm}', Normalized destination: '{destination_norm}'")

    found_matches = [] # List to store all possible route options found

    if not all_bus_routes:
        print("Error: all_bus_routes is empty!")
        return jsonify({"error": "Bus route data not loaded on server. Please contact support or check server logs."}), 500

    for route in all_bus_routes:
        route_id = route.get("route_id")
        route_name = route.get("route_name")
        stops_data = route.get("stops_data", {})
        fare_matrix = route.get("fare_matrix", {})
        fare_rate_per_km = route.get("fare_rate_per_km", 2.45)
        minimum_fare = route.get("minimum_fare", 10.0)

        if not (route_id and route_name and stops_data and fare_matrix):
            continue

        if origin_norm in stops_data and destination_norm in stops_data:
            print(f"  Found '{origin_norm}' and '{destination_norm}' in stops_data for route {route_id}!")

            non_ac_cost_data_from_matrix = None

            fare_key_forward = (origin_norm, destination_norm) 
            fare_key_backward = (destination_norm, origin_norm) 

            print(f"    Looking for fare_key_forward: {fare_key_forward} (as tuple) in fare_matrix.")
            print(f"    Looking for fare_key_backward: {fare_key_backward} (as tuple) in fare_matrix.")

            if fare_key_forward in fare_matrix:
                non_ac_cost_data_from_matrix = fare_matrix[fare_key_forward]
            elif fare_key_backward in fare_matrix:
                non_ac_cost_data_from_matrix = fare_matrix[fare_key_backward]
            else:
                print(f"    No direct fare found in fare_matrix for {origin_norm}-{destination_norm} in route {route_id}. Skipping this route for this pair.")
                pass 

            if non_ac_cost_data_from_matrix is not None and isinstance(non_ac_cost_data_from_matrix, list) and len(non_ac_cost_data_from_matrix) == 2:
                non_ac_cost = non_ac_cost_data_from_matrix[0]
                calculated_distance_km = non_ac_cost_data_from_matrix[1]
                
                ac_cost = non_ac_cost + AC_BUS_INCREASE

                found_matches.append({
                    "route_id": route_id,
                    "route_name": route_name,
                    "distance": round(calculated_distance_km, 2),
                    "non_ac_cost": round(non_ac_cost, 2),
                    "ac_cost": round(ac_cost, 2)
                })
                print(f"  Added match for route {route_id}.")

    print(f"--- Calculate Response ---")
    if not found_matches:
        print(f"No matches found. Returning error message.")
        return jsonify({"error": "These two places are not from the same route. You cannot go from "
                                 f"{origin_input} to {destination_input} using the same bus."}), 404
    else:
        print(f"Found {len(found_matches)} matches. Returning 200 OK.")
        return jsonify({"routes_found": found_matches})

# --- Run the Flask development server ---
if __name__ == '__main__':
    app.run(debug=True)