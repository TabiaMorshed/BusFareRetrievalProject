from flask import Flask, request, jsonify

test_app = Flask(__name__)

@test_app.route('/test_calculate', methods=['POST'])
def test_calculate():
    print("Received POST request to /test_calculate!") # This will print in your terminal
    data = request.json
    origin = data.get('origin', 'N/A')
    destination = data.get('destination', 'N/A')
    return jsonify({"message": f"Test successful for {origin} to {destination}", "status": "ok"}), 200

@test_app.route('/')
def test_index():
    return "<html><body><h1>Test Page</h1><form method='POST' action='/test_calculate'><input type='text' name='origin' value='TestOrigin'><input type='text' name='destination' value='TestDest'><button type='submit'>Test Calculate</button></form><script>async function postData(url = '', data = {}) { const response = await fetch(url, { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data)}); return response.json(); } document.querySelector('form').addEventListener('submit', async (e) => { e.preventDefault(); const result = await postData('/test_calculate', { origin: 'OriginFromJS', destination: 'DestFromJS' }); console.log(result); });</script></body></html>"

if __name__ == '__main__':
    test_app.run(debug=True, port=5001) # Run on a different port to avoid conflicts