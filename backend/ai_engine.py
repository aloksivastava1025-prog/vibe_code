import os
import ollama
from dotenv import load_dotenv
import json

# Load env variables
# Load env variables
env_path = os.path.join(os.path.dirname(__file__), '.env')
print(f"[DEBUG] Loading env from: {env_path}, Exists: {os.path.exists(env_path)}")
load_dotenv(env_path, override=True)

class AIEngine:
    def __init__(self):
        # Default to 'mistral' if not specified. User can change this in .env
        self.model = os.getenv("OLLAMA_MODEL", "mistral")
        self.domain = "General"
        self._cache = {} # Cache for analysis results
        print(f"[DEBUG] Raw Env OLLAMA_MODEL: {os.getenv('OLLAMA_MODEL')}")
        print(f"AI Engine initialized with local model: {self.model}")

    def set_domain(self, domain):
        self.domain = domain

    def explain_metric(self, metric, data_context):
        prompt = f"""
        Act as a {self.domain} Expert.
        Explain WHY the metric '{metric}' might be showing specific patterns in this data.
        
        Data Context:
        {data_context.describe().to_string()}
        
        Provide a concise, plain-english explanation (max 50 words). Start with "The {metric}..."
        """
        try:
            response = ollama.chat(model=self.model, messages=[
                {'role': 'user', 'content': prompt}
            ])
            return response['message']['content']
        except Exception as e:
            return f"Could not explain: {str(e)}. Ensure Ollama is running."

    def ask(self, question, data_context):
        if data_context is None or data_context.empty:
            yield "Please upload a file first so I can analyze it."
            return

        # Construct prompt using RICH context
        prompt = self._build_prompt(question, data_context)
        
        print(f"\n[DEBUG] CHAT PROMPT:\n{prompt}\n")
        
        try:
            # Enable streaming
            stream = ollama.chat(model=self.model, messages=[
                {'role': 'user', 'content': prompt}
            ], stream=True)
            
            for chunk in stream:
                if 'message' in chunk and 'content' in chunk['message']:
                    yield chunk['message']['content']
                    
        except Exception as e:
            yield f"Error communicating with Local AI: {str(e)}. Is Ollama running?"

    def _get_rich_stats(self, df):
        """Helper to generate detailed stats for ANY size dataframe"""
        stats_summary = []
        stats_summary.append(f"Dimensions: {df.shape[0]} rows x {df.shape[1]} columns")
        
        # Numeric Stats
        num_cols = df.select_dtypes(include=['number'])
        if not num_cols.empty:
            stats_summary.append("\nNumeric Statistics (All Rows):")
            # describe() is powerful
            desc = num_cols.describe(percentiles=[0.05, 0.25, 0.5, 0.75, 0.95]).to_string()
            stats_summary.append(desc)
            
        # Categorical Stats
        cat_cols = df.select_dtypes(include=['object', 'category'])
        if not cat_cols.empty:
            stats_summary.append("\nCategorical Samples:")
            for c in cat_cols.columns[:5]:
                uniques = df[c].unique()
                if len(uniques) < 20:
                    stats_summary.append(f"{c}: {', '.join(map(str, uniques))}")
                else:
                    stats_summary.append(f"{c}: {len(uniques)} unique values. Examples: {', '.join(map(str, uniques[:5]))}")
        
        return "\n".join(stats_summary)

    def _build_prompt(self, question, df):
        num_rows = min(len(df), 10)
        preview = df.head(num_rows).to_string()
        stats = self._get_rich_stats(df)
        
        prompt = f"""You are Alex, a Senior Data Analyst. Answer based on the COMPREHENSIVE data statistics below.
        
        DATASET STATS (Covers ALL {len(df)} rows):
        {stats}
        
        DATA PREVIEW (First {num_rows} rows):
        {preview}
        
        USER QUESTION: {question}
        
        CRITICAL RULES:
        1. Base your answer on the STATISTICS provided above (which cover the WHOLE file).
        2. Do not say "I can only see 10 rows". You have the stats for everything.
        3. If asked for max/min/avg, use the "Numeric Statistics" section.
        4. Be concise and professional.
        
        Answer:"""
        return prompt

    def generate_detailed_analysis(self, data_context):
        if data_context is None or data_context.empty:
            return {"error": "No data"}

        # Build a richer context for "Senior Analyst" Mode
        num_rows = min(len(data_context), 10)
        preview = data_context.head(num_rows).to_string()
        
        # Calculate rich stats using shared helper
        stats_text = self._get_rich_stats(data_context)
        
        # --- CACHING LAYER ---
        # unique key based on the data statistics (which represents the dataset state)
        cache_key = hash(stats_text)
        if cache_key in self._cache:
            print(f"[DEBUG] Serving Analysis from CACHE (Key: {cache_key})")
            return self._cache[cache_key]
        # ---------------------
        
        prompt = f"""You are a Senior Business Intelligence Analyst. 
        Your goal is to provide deep, actionable insights based on the ENTIRE dataset, utilizing the statistical summary below.
        
        DATA CONTEXT:
        {stats_text}
        
        DATA PREVIEW (First {num_rows} rows):
        {preview}
        
        Generate a JSON response with exactly this structure:
        {{
          "insights": ["insight 1", "insight 2", "insight 3", "insight 4"],
          "actions": ["action 1", "action 2", "action 3"],
          "story": "A professional executive summary of the business situation."
        }}
        
        ANALYSIS GUIDELINES:
        1. **Volatility & Distribution**: Look at Standard Deviation (std) and Percentiles (25%, 75%). Are there wide gaps?
        2. **Outliers**: Compare Max values to the 95% or 75% quartiles.
        3. **Correlations/Trends**: If you see columns like 'Date' or 'Month', infer trends.
        4. **Specifics**: Cite actual numbers from the stats.
        5. **Insights**: Provide 4 high-quality insights.
        
        Output ONLY the JSON."""
        
        print(f"\n[DEBUG] FINAL PROMPT SENT TO AI:\n{prompt}\n[DEBUG] END PROMPT\n")
        
        try:
            response = ollama.chat(model=self.model, messages=[
                {'role': 'user', 'content': prompt}
            ])
            text = response['message']['content']
            print(f"\n[DEBUG] RAW AI RESPONSE:\n{text}\n")
            
            # Clean markdown wrappers
            text = text.replace("```json", "").replace("```", "").strip()
            
            # Try to parse and validate
            import json
            parsed = json.loads(text)
            
            # Ensure all required keys exist
            if not all(k in parsed for k in ['insights', 'actions', 'story']):
                raise ValueError("Missing required keys")
            
            # --- SAVE TO CACHE ---
            self._cache[cache_key] = text
            # ---------------------
            
            return text
        except Exception as e:
            print(f"[DEBUG] CEO Mode Error: {str(e)}")
            # Return a safe fallback
            return json.dumps({
                "insights": [
                    f"Dataset contains {len(data_context)} rows",
                    f"Columns: {', '.join(data_context.columns.tolist()[:3])}",
                    "Analysis requires more data for detailed insights"
                ],
                "actions": [
                    "Upload more historical data for trend analysis",
                    "Ensure all key metrics are included in the dataset",
                    "Review data quality and completeness"
                ],
                "story": f"The current dataset has {len(data_context)} records. To provide actionable CEO-level insights, we need more comprehensive data covering longer time periods and additional business metrics."
            })
