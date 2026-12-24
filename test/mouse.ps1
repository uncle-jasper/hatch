# a real mouse for test/grab.js: reads one command a line, answers with one line
Add-Type -TypeDefinition @'
using System;using System.Text;using System.Collections.Generic;using System.Runtime.InteropServices;
public static class M{
 [StructLayout(LayoutKind.Sequential)]public struct R{public int l,t,r,b;}
 [StructLayout(LayoutKind.Sequential)]public struct P{public int x,y;}
 public delegate bool E(IntPtr h,IntPtr p);
 [DllImport("user32.dll")]public static extern bool SetProcessDPIAware();
 [DllImport("user32.dll")]public static extern bool SetCursorPos(int x,int y);
 [DllImport("user32.dll")]public static extern void mouse_event(uint f,int x,int y,uint d,UIntPtr e);
 [DllImport("user32.dll")]public static extern void keybd_event(byte k,byte s,uint f,UIntPtr e);
 [DllImport("user32.dll")]public static extern bool EnumChildWindows(IntPtr h,E e,IntPtr p);
 [DllImport("user32.dll")]public static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out R r);
 [DllImport("user32.dll")]public static extern IntPtr WindowFromPoint(P p);
 [DllImport("user32.dll")]public static extern IntPtr GetAncestor(IntPtr h,uint f);
 [DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern int GetClassName(IntPtr h,StringBuilder s,int n);
 static string C(IntPtr h){var s=new StringBuilder(200);GetClassName(h,s,200);return s.ToString();}
 public static string Info(long hw,int x,int y){
  var h=new IntPtr(hw);R r;GetWindowRect(h,out r);var o=new StringBuilder("win "+r.l+","+r.t+" "+(r.r-r.l)+"x"+(r.b-r.t));
  EnumChildWindows(h,(c,p)=>{R q;GetWindowRect(c,out q);o.Append(" | "+C(c)+" "+(IsWindowVisible(c)?"shown":"HIDDEN")+" "+q.l+","+q.t+" "+(q.r-q.l)+"x"+(q.b-q.t));return true;},IntPtr.Zero);
  var z=new P();z.x=x;z.y=y;var u=WindowFromPoint(z);o.Append(" | under "+C(u)+(GetAncestor(u,2)==h?" (pet)":" (OTHER)")+" | front "+C(GetForegroundWindow()));return o.ToString();}
}
'@
[void][M]::SetProcessDPIAware();$z=[UIntPtr]::Zero
while($null -ne ($l=[Console]::In.ReadLine())){
 $a=$l.Split(' ');$o='ok'
 switch($a[0]){
  'move'{[void][M]::SetCursorPos([int]$a[1],[int]$a[2]);[M]::mouse_event(1,0,0,0,$z)}
  'down'{[M]::mouse_event(2,0,0,0,$z)} 'up'{[M]::mouse_event(4,0,0,0,$z)}
  'rdown'{[M]::mouse_event(8,0,0,0,$z)} 'rup'{[M]::mouse_event(16,0,0,0,$z)}
  'esc'{[M]::keybd_event(27,0,0,$z);[M]::keybd_event(27,0,2,$z)}
  'info'{$o=[M]::Info([long]$a[1],[int]$a[2],[int]$a[3])}
 }
 [Console]::Out.WriteLine($o);[Console]::Out.Flush()
}
