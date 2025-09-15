# Samples

This folder contains sample scripts for interacting with the ServerlessDays DynamoDB table.

## search-by-city.ts

A TypeScript script that searches for conferences by city using DynamoDB scan with a filter expression.

### Prerequisites

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure AWS credentials (one of the following):

   - AWS CLI: `aws configure`
   - Environment variables: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`
   - IAM role (if running on EC2/Lambda)

3. Ensure the DynamoDB table exists:
   ```bash
   npm run deploy
   ```

### Usage

Run the script using npm script with tsx:

```bash
# Search for conferences in Milan (default)
npm run search-city

# Search for conferences in a specific city
npm run search-city Milan
npm run search-city London
npm run search-city "New York"
```

Alternatively, run directly with tsx:

```bash
# Search for conferences in Milan (default)
npx tsx samples/search-by-city.ts

# Search for conferences in a specific city
npx tsx samples/search-by-city.ts "Milan"
npx tsx samples/search-by-city.ts "London"
npx tsx samples/search-by-city.ts "New York"
```

Or with ts-node:

```bash
# Search for conferences in Milan (default)
npx ts-node samples/search-by-city.ts

# Search for conferences in a specific city
npx ts-node samples/search-by-city.ts "Milan"
```

### Example Output

```
🚀 ServerlessDays Conference Search
===================================
🔍 Searching for conferences in Milan...
✅ Found 2 conference(s) in Milan:
----------------------------------------
1. Conference: ServerlessDays Milan 2025
   ID: conf-milan-2025
   City: Milan
   Date: 2025-10-15
   Venue: Palazzo delle Stelline
----------------------------------------
2. Conference: ServerlessDays Milan 2024
   ID: conf-milan-2024
   City: Milan
   Date: 2024-10-20
   Venue: Microsoft House
----------------------------------------

📊 Scanned 15 items, found 2 matches
```

### Table Schema

The script expects the DynamoDB table to have the following structure:

- **Partition Key**: `id` (String)
- **Attributes**:
  - `name` (String) - Conference name
  - `city` (String) - Conference city
  - `date` (String) - Conference date
  - `venue` (String) - Conference venue

### Notes

- The script uses a `scan` operation with a filter expression, which reads all items and then filters them
- For better performance with large datasets, consider using a Global Secondary Index (GSI) on the city attribute
- The script includes error handling and detailed console output for debugging
