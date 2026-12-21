using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Web.Script.Serialization;
using System.Windows.Forms;

internal sealed class SupabaseSetup : Form {
    private readonly string root;
    private readonly TextBox secret = new TextBox();
    private readonly Label result = new Label();
    private readonly Button save = new Button();
    private readonly JavaScriptSerializer json = new JavaScriptSerializer();
    private const string ProjectUrl="https://zzeausxoxkmppfsejooa.supabase.co";
    internal SupabaseSetup(string workspace) {
        root=workspace; Text="VALNNAILS | Conectar Supabase";
        ClientSize=new Size(650,420); StartPosition=FormStartPosition.CenterScreen;
        FormBorderStyle=FormBorderStyle.FixedDialog; MaximizeBox=false;
        Font=new Font("Segoe UI",10); BackColor=ColorTranslator.FromHtml("#FAF7F2");
        LabelAt("Proyecto: VALNNAILS's Project",22,28);
        TextBox url=new TextBox(); url.SetBounds(24,58,600,28); url.ReadOnly=true; url.Text=ProjectUrl; Controls.Add(url);
        LabelAt("Supabase > Settings > API Keys > Secret keys",110,28);
        LabelAt("Pega la clave que empieza por sb_secret_",144,28);
        secret.SetBounds(24,178,600,30); secret.MaxLength=256; secret.UseSystemPasswordChar=true; Controls.Add(secret);
        LabelAt("Se comprueba con Supabase y se guarda cifrada en este equipo.\r\nLa clave no se muestra en el chat. No modifica tus claves de Google.",230,52);
        result.SetBounds(24,289,600,50); Controls.Add(result);
        save.Text="Comprobar y guardar"; save.SetBounds(24,355,330,40);
        save.BackColor=ColorTranslator.FromHtml("#48245E"); save.ForeColor=Color.White; Controls.Add(save); save.Click+=Save;
        Button close=new Button(); close.Text="Cerrar"; close.SetBounds(470,355,154,40); Controls.Add(close); close.Click+=delegate { Close(); };
        FormClosed+=delegate { secret.Clear(); };
    }
    private void LabelAt(string text,int top,int height) { Label l=new Label(); l.Text=text; l.SetBounds(24,top,600,height); Controls.Add(l); }
    private void Status(string state) { Directory.CreateDirectory(Path.Combine(root,".data")); File.WriteAllText(Path.Combine(root,".data","supabase-setup-status.json"),json.Serialize(new { state=state,updatedAt=DateTime.UtcNow.ToString("o") })); }
    private void Save(object sender,EventArgs args) {
        save.Enabled=false; result.Text="Comprobando..."; Refresh();
        try {
            ProcessStartInfo start=new ProcessStartInfo(); start.FileName=Environment.GetEnvironmentVariable("VALNNAILS_NODE") ?? "node.exe";
            start.Arguments="\""+Path.Combine(root,"scripts","supabase-config.mjs")+"\""; start.WorkingDirectory=root;
            start.UseShellExecute=false; start.CreateNoWindow=true; start.RedirectStandardInput=true; start.RedirectStandardOutput=true; start.RedirectStandardError=true;
            using (Process p=Process.Start(start)) {
                p.StandardInput.Write(json.Serialize(new { url=ProjectUrl,secret=secret.Text })); p.StandardInput.Close();
                string response=p.StandardOutput.ReadToEnd(); p.StandardError.ReadToEnd(); p.WaitForExit();
                Dictionary<string,object> answer=json.Deserialize<Dictionary<string,object>>(response);
                if ((bool)answer["ok"]) { Status("saved"); secret.Clear(); result.Text="Clave verificada y guardada. Puedes cerrar y volver a Codex."; }
                else {
                    string code=(string)answer["code"];
                    result.Text=code=="CONFIG_EXISTS" ? "La conexion ya existe. Se conservo su clave sin sobrescribirla." :
                        code=="KEY_REJECTED" ? "Supabase rechazo la clave. Revisa que sea una Secret key del proyecto indicado." :
                        code=="INVALID_SUPABASE" ? "Revisa la clave: debe comenzar por sb_secret_ y no contener espacios." :
                        code=="GOOGLE_FIRST" ? "Primero debe existir la configuracion privada local de Google." :
                        "No se pudo comprobar o guardar. Revisa la conexion a internet e intenta otra vez.";
                    save.Enabled=true;
                }
            }
        } catch { result.Text="No se pudo guardar. No pegues la clave en el chat."; save.Enabled=true; }
    }
    [STAThread] private static int Main(string[] args) {
        try { Application.EnableVisualStyles(); using (SupabaseSetup f=new SupabaseSetup(Directory.GetCurrentDirectory())) {
            if (args.Length>0 && args[0]=="--self-test") return f.secret.UseSystemPasswordChar && f.Controls.Count>8 ? 0 : 1;
            f.Status("awaiting_input"); f.ShowDialog(); } return 0;
        } catch { return 1; }
    }
}
