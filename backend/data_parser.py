import pandas as pd
import io

class DataParser:
    def __init__(self):
        self.df = None
        self.meta = {}

    def parse_file(self, contents, filename):
        try:
            if filename.endswith('.csv'):
                try:
                    self.df = pd.read_csv(io.BytesIO(contents), encoding='utf-8')
                except UnicodeDecodeError:
                    self.df = pd.read_csv(io.BytesIO(contents), encoding='ISO-8859-1')
            elif filename.endswith(('.xls', '.xlsx')):
                self.df = pd.read_excel(io.BytesIO(contents))
            else:
                raise ValueError("Unsupported file format")
            
            # Clean column names
            self.df.columns = [str(col).strip() for col in self.df.columns]
            return self._analyze_data()
        except Exception as e:
            return {"error": str(e)}

    def _analyze_data(self):
        if self.df is None:
            return {}

        columns = self.df.columns.tolist()
        
        # Simple heuristic to identify column types
        dtypes = self.df.dtypes.astype(str).to_dict()
        
        # Identify numeric columns for metrics
        numeric_cols = [col for col, dtype in dtypes.items() if 'int' in dtype or 'float' in dtype]
        
        # Identify date columns (heuristic)
        date_cols = []
        for col in columns:
            if 'date' in col.lower() or 'time' in col.lower():
                try:
                    self.df[col] = pd.to_datetime(self.df[col])
                    date_cols.append(col)
                except:
                    pass
        
        # Generate basic KPIs - Optimized to avoid full describe
        kpis = []
        for col in numeric_cols[:4]: # Top 4 numeric cols
            total = float(self.df[col].sum())
            kpis.append({
                "label": f"Total {col}",
                "value": f"{total:,.2f}"
            })

        # OPTIMIZATION: Do not use describe(include='all') as it is very slow for large/obj columns
        # Only describe numeric columns
        description = {}
        if numeric_cols:
             description = self.df[numeric_cols].describe().to_dict()

        # Replace NaN with None for JSON serialization
        # Optimized: only replace in the dicts we send, not the whole DF if not needed
        # (Though we do send preview, so we need to handle NaN there)
        preview = self.df.head(10).replace({float('nan'): None}).to_dict(orient='records')

        # Data Health & Quality Checks
        total_cells = self.df.size
        missing_cells = self.df.isnull().sum().sum()
        completeness_score = round(((total_cells - missing_cells) / total_cells) * 100, 1) if total_cells > 0 else 0
        
        quality_issues = []
        if completeness_score < 80:
            quality_issues.append("Low data completeness (< 80%). Some insights may be less accurate.")
        
        # Check for empty columns
        empty_cols = [col for col in columns if self.df[col].isnull().all()]
        if empty_cols:
            quality_issues.append(f"Columns with no data: {', '.join(empty_cols)}")

        return {
            "columns": columns,
            "dtypes": dtypes,
            "rowCount": len(self.df),
            "kpis": kpis,
            "numericColumns": numeric_cols,
            "dateColumns": date_cols,
            "preview": preview,
            "completeness": completeness_score,
            "quality_issues": quality_issues
        }

    def get_data_for_chart(self, x_col, y_col):
        if self.df is None:
            return []
        # Basic aggregation for charts
        if x_col and y_col:
            # check if x is numerical or categorical
            # If numerical/date, maybe line chart?
            # For now just return raw data limited
            data = self.df[[x_col, y_col]].dropna().head(100).to_dict(orient='records')
            return data
        return []

    def get_rich_summary(self):
        """
        Generates a statistical summary of the ENTIRE dataset.
        This allows the AI to understand the whole file without reading every row.
        """
        if self.df is None or self.df.empty:
            return "No data available."
            
        summary = []
        summary.append(f"TOTAL ROWS: {len(self.df)}")
        summary.append(f"COLUMNS: {', '.join(self.df.columns)}")
        
        # Numeric Stats
        numeric_cols = self.df.select_dtypes(include=['number']).columns
        if not numeric_cols.empty:
            summary.append("\nNUMERIC STATISTICS (Computed over ALL rows):")
            stats = self.df[numeric_cols].describe(percentiles=[0.25, 0.5, 0.75]).T
            for col, row in stats.iterrows():
                summary.append(
                    f"- {col}: Mean={row['mean']:.2f}, Min={row['min']:.2f}, Max={row['max']:.2f}, "
                    f"StdDev={row['std']:.2f}, Median={row['50%']:.2f}"
                )
        
        # Categorical Stats
        cat_cols = self.df.select_dtypes(exclude=['number', 'datetime']).columns
        if not cat_cols.empty:
            summary.append("\nCATEGORICAL COLUMNS (Top values):")
            for col in cat_cols:
                if self.df[col].nunique() < 50: # Only summarize low cardinality
                    top = self.df[col].value_counts().head(5).to_dict()
                    top_str = ", ".join([f"{k} ({v})" for k, v in top.items()])
                    summary.append(f"- {col}: {self.df[col].nunique()} unique. Top: {top_str}")
                else:
                    summary.append(f"- {col}: {self.df[col].nunique()} unique values (High Cardinality)")

        # Date Stats
        date_cols = self.df.select_dtypes(include=['datetime']).columns
        if not date_cols.empty:
             summary.append("\nDATE RANGES:")
             for col in date_cols:
                 summary.append(f"- {col}: From {self.df[col].min()} to {self.df[col].max()}")

        return "\n".join(summary)
