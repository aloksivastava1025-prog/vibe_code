import requests

url = 'http://localhost:8000/upload'
# col2 has a missing value
files = {'file': ('test_nan.csv', 'col1,col2,col3\n1,2,3\n4,,6\n', 'text/csv')}

try:
    response = requests.post(url, files=files)
    print(f"Status Code: {response.status_code}")
    print(f"Response: {response.text}")
except Exception as e:
    print(f"Error: {e}")
