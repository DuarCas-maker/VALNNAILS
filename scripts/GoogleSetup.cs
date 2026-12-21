using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Web.Script.Serialization;
using System.Windows.Forms;

internal sealed class GoogleSetup : Form {
    private readonly string root;
    private readonly TextBox email = new TextBox(), client = new TextBox(), secret = new TextBox();
    private readonly Label result = new Label();
    private readonly Button save = new Button(), import = new Button();
    private const string Callback = "http://localhost:3000/api/auth/callback";
    private readonly JavaScriptSerializer json = new JavaScriptSerializer();

    internal GoogleSetup(string workspace) {
        root = Path.GetFullPath(workspace);
        Text = "VALNNAILS | Conectar Google Calendar";
        ClientSize = new Size(645, 595); StartPosition = FormStartPosition.CenterScreen;
        FormBorderStyle = FormBorderStyle.FixedDialog; MaximizeBox = false;
        Font = new Font("Segoe UI", 10); BackColor = ColorTranslator.FromHtml("#FAF7F2");
        LabelAt("Introduce las credenciales aqui. No se envian al chat.", 18);
        LabelAt("Cuenta de Google que administrara VALNNAILS", 56); InputAt(email, 82); email.MaxLength = 254;
        LabelAt("OAuth Client ID (Aplicacion web)", 125); InputAt(client, 151); client.MaxLength = 256;
        LabelAt("OAuth Client Secret", 194); InputAt(secret, 220); secret.MaxLength = 512; secret.UseSystemPasswordChar = true;
        import.Text = "Importar JSON de Google..."; import.SetBounds(24,265,270,38); Controls.Add(import); import.Click += ImportJson;
        LabelAt("URI de redireccion que debes registrar en Google:",322);
        TextBox callback = new TextBox(); InputAt(callback,349); callback.Text = Callback; callback.ReadOnly = true;
        Label info = LabelAt("Google Auth Platform > Clientes > Crear cliente > Aplicacion web.\r\nSolo Calendar API. La autorizacion se completa despues en Google.",394); info.Height = 45;
        result.SetBounds(24,447,595,52); Controls.Add(result);
        save.Text = "Guardar configuracion privada"; save.SetBounds(24,520,350,42);
        save.BackColor = ColorTranslator.FromHtml("#48245E"); save.ForeColor = Color.White;
        Controls.Add(save); save.Click += SaveConfig;
        Button cancel = new Button(); cancel.Text="Cerrar"; cancel.SetBounds(455,520,164,42); Controls.Add(cancel);
        cancel.Click += delegate { Close(); };
        FormClosed += delegate { secret.Clear(); client.Clear(); email.Clear(); };
    }
    private Label LabelAt(string text, int top) {
        Label label = new Label(); label.Text=text; label.SetBounds(24,top,595,24); Controls.Add(label); return label;
    }
    private void InputAt(TextBox input, int top) { input.SetBounds(24,top,595,28); Controls.Add(input); }
    private void Message(string text, bool error) { result.Text=text; result.ForeColor=error ? Color.DarkRed : ColorTranslator.FromHtml("#48245E"); }
    internal void Status(string state) {
        string directory = Path.Combine(root,".data"); Directory.CreateDirectory(directory);
        File.WriteAllText(Path.Combine(directory,"google-setup-status.json"),json.Serialize(new { state=state,updatedAt=DateTime.UtcNow.ToString("o") }));
    }
    private void ImportJson(object sender, EventArgs args) {
        using (OpenFileDialog picker = new OpenFileDialog()) {
            picker.Title="Selecciona el JSON OAuth descargado de Google"; picker.Filter="JSON OAuth (*.json)|*.json";
            if (picker.ShowDialog(this) != DialogResult.OK) return;
            try {
                if (new FileInfo(picker.FileName).Length > 65536) throw new InvalidDataException();
                Dictionary<string,object> data = json.Deserialize<Dictionary<string,object>>(File.ReadAllText(picker.FileName));
                if (!data.ContainsKey("web") || data.ContainsKey("installed")) throw new InvalidDataException();
                Dictionary<string,object> web = data["web"] as Dictionary<string,object>;
                bool matches=false;
                foreach (object uri in (System.Collections.IEnumerable)web["redirect_uris"]) if ((string)uri == Callback) matches=true;
                if (!matches) throw new InvalidDataException();
                client.Text=(string)web["client_id"]; secret.Text=(string)web["client_secret"];
                Message("JSON importado. Completa el correo y guarda la configuracion.",false);
            } catch { Message("Revisa que el JSON sea un cliente Web e incluya exactamente la URI indicada.",true); }
        }
    }
    private void SaveConfig(object sender, EventArgs args) {
        save.Enabled=false;
        try {
            ProcessStartInfo start = new ProcessStartInfo();
            start.FileName=Environment.GetEnvironmentVariable("VALNNAILS_NODE") ?? "node.exe";
            start.Arguments="\""+Path.Combine(root,"scripts","google-config.mjs")+"\"";
            start.WorkingDirectory=root; start.UseShellExecute=false; start.CreateNoWindow=true;
            start.RedirectStandardInput=true; start.RedirectStandardOutput=true; start.RedirectStandardError=true;
            using (Process process = Process.Start(start)) {
                process.StandardInput.Write(json.Serialize(new { email=email.Text,clientId=client.Text,clientSecret=secret.Text }));
                process.StandardInput.Close();
                string response=process.StandardOutput.ReadToEnd(); process.StandardError.ReadToEnd(); process.WaitForExit();
                Dictionary<string,object> answer=json.Deserialize<Dictionary<string,object>>(response);
                if ((bool)answer["ok"]) {
                    Status("saved"); secret.Clear(); client.Clear(); email.Clear(); import.Enabled=false;
                    Message("Configuracion guardada. Puedes cerrar esta ventana y volver a Codex.",false);
                } else {
                    string code=(string)answer["code"];
                    Dictionary<string,string> messages=new Dictionary<string,string> {
                        {"CONFIG_EXISTS","Ya existe .env.local. Se conservo sin sobrescribir sus claves."},
                        {"INVALID_EMAIL","Revisa el correo de la cuenta administradora."},
                        {"INVALID_CLIENT","Revisa el Client ID del cliente OAuth Web."},
                        {"INVALID_SECRET","Revisa el Client Secret del cliente OAuth Web."},
                        {"INVALID_INPUT","Revisa los campos: no se permiten saltos de linea ni valores adicionales."},
                        {"PRIVATE_PERMISSIONS","No se pudieron establecer permisos privados. No se guardo la configuracion."}
                    };
                    Message(messages.ContainsKey(code) ? messages[code] : "No se pudo guardar la configuracion privada. Revisa la carpeta del proyecto.",true);
                    save.Enabled=true;
                }
            }
        } catch { Message("No se pudo guardar. No pegues las claves en el chat.",true); save.Enabled=true; }
    }
    [STAThread]
    private static int Main(string[] args) {
        try {
            Application.EnableVisualStyles();
            string root=Directory.GetCurrentDirectory();
            using (GoogleSetup form=new GoogleSetup(root)) {
                if (args.Length > 0 && args[0] == "--self-test") return form.secret.UseSystemPasswordChar && form.Controls.Count > 10 ? 0 : 1;
                form.Status("awaiting_input"); form.ShowDialog();
            }
            return 0;
        } catch { return 1; }
    }
}
