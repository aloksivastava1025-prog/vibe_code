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
            return "Please upload a file first so I can analyze it."

        # Construct prompt
        prompt = self._build_prompt(question, data_context)
        
        try:
            response = ollama.chat(model=self.model, messages=[
                {'role': 'user', 'content': prompt}
            ])
            return response['message']['content']
        except Exception as e:
            return f"Error communicating with Local AI: {str(e)}. Is Ollama running?"

    def _build_prompt(self, question, df):
        # Show ALL data for small datasets (< 20 rows), otherwise show more rows
        num_rows = min(len(df), 10)
        columns = ", ".join(df.columns.tolist())
        
        # Show actual data with index for reference
        preview = df.head(num_rows).to_string()
        
        # Get key statistics
        try:
            numeric_cols = df.select_dtypes(include=['number']).columns.tolist()
            if numeric_cols:
                stats_dict = {}
                for col in numeric_cols:
                    stats_dict[col] = {
                        'total': float(df[col].sum()),
                        'average': float(df[col].mean()),
                        'min': float(df[col].min()),
                        'max': float(df[col].max())
                    }
                stats = "\n".join([f"{col}: Total={s['total']:.2f}, Avg={s['average']:.2f}, Min={s['min']:.2f}, Max={s['max']:.2f}" 
                                   for col, s in stats_dict.items()])
            else:
                stats = "No numeric columns"
        except Exception:
            stats = "Statistics unavailable"
        
        prompt = f"""You are Alex, a data analyst. Answer based ONLY on the data below.

DATASET ({len(df)} rows total):
{preview}

STATISTICS:
{stats}

USER QUESTION: {question}

CRITICAL RULES:
1. Use ONLY the numbers from the data above. Do NOT make up or estimate values.
2. If asked about a metric, calculate it from the actual data shown.
3. If the data doesn't contain the answer, say "I don't see that information in the current data."
4. Be specific: cite actual numbers from the dataset.
5. Keep answers under 3 sentences.

Answer:"""
        return prompt

    def generate_detailed_analysis(self, data_context):
        if data_context is None or data_context.empty:
            return {"error": "No data"}

        # Build a simple, focused prompt for CEO Mode
        num_rows = min(len(data_context), 10)
        preview = data_context.head(num_rows).to_string()
        
        # Calculate key metrics
        try:
            numeric_cols = data_context.select_dtypes(include=['number']).columns.tolist()
            metrics_summary = []
            for col in numeric_cols[:4]:  # Top 4 metrics
                total = float(data_context[col].sum())
                avg = float(data_context[col].mean())
                metrics_summary.append(f"{col}: Total={total:.2f}, Average={avg:.2f}")
            metrics_text = "\n".join(metrics_summary)
        except Exception:
            metrics_text = "No numeric data available"
        
        prompt = f"""You are a business analyst. Analyze this data and provide a CEO-level summary.

DATA ({len(data_context)} rows):
{preview}

KEY METRICS:
{metrics_text}

Generate a JSON response with exactly this structure:
{{
  "insights": ["insight 1", "insight 2", "insight 3"],
  "actions": ["action 1", "action 2", "action 3"],
  "story": "A brief business narrative paragraph"
}}

Rules:
- insights: 3 specific observations from the data (e.g., "Revenue increased 20% from Jan to Feb")
- actions: 3 concrete recommendations (e.g., "Focus on North region which shows 50% growth")
- story: 2-3 sentences summarizing the overall business situation

Output ONLY the JSON. No markdown, no explanation."""
        
        try:
            response = ollama.chat(model=self.model, messages=[
                {'role': 'user', 'content': prompt}
            ])
            text = response['message']['content']
            # Clean markdown wrappers
            text = text.replace("```json", "").replace("```", "").strip()
            
            # Try to parse and validate
            import json
            parsed = json.loads(text)
            
            # Ensure all required keys exist
            if not all(k in parsed for k in ['insights', 'actions', 'story']):
                raise ValueError("Missing required keys")
            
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
