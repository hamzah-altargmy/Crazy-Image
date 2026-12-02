using System.Drawing.Imaging;
using System.Runtime.InteropServices;
using Microsoft.Win32;
namespace CrazyImage;

internal static class FileTypeIcons
{
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct ShellInfo
    {
        public IntPtr Icon; public int Index; public uint Attributes;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)] public string DisplayName;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 80)] public string TypeName;
    }
    [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
    private static extern IntPtr SHGetFileInfo(string path, uint attributes, ref ShellInfo info, uint size, uint flags);
    [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
    private static extern uint ExtractIconEx(string path, int index, out IntPtr large, IntPtr small, uint count);
    [DllImport("user32.dll")] private static extern bool DestroyIcon(IntPtr icon);
    public static string? Read(string extension, string? program = null)
    {
        IntPtr handle = IntPtr.Zero;
        try
        {
            if (program != null)
            {
                using var key = Registry.ClassesRoot.OpenSubKey(program + @"\DefaultIcon");
                string? value = key?.GetValue(null) as string;
                int comma = value?.LastIndexOf(',') ?? -1;
                if (comma > 0 && int.TryParse(value![(comma + 1)..], out var index))
                {
                    string resource = Environment.ExpandEnvironmentVariables(value[..comma].Trim('"'));
                    if (File.Exists(resource)) ExtractIconEx(resource, index, out handle, IntPtr.Zero, 1);
                }
            }
            if (handle == IntPtr.Zero)
            {
                var info = new ShellInfo(); SHGetFileInfo(extension, 0x80, ref info, (uint)Marshal.SizeOf<ShellInfo>(), 0x110);
                handle = info.Icon;
            }
            if (handle == IntPtr.Zero) return null;
            using var bitmap = Icon.FromHandle(handle).ToBitmap();
            using var stream = new MemoryStream(); bitmap.Save(stream, ImageFormat.Png);
            return "data:image/png;base64," + Convert.ToBase64String(stream.ToArray());
        }
        finally { if (handle != IntPtr.Zero) DestroyIcon(handle); }
    }
}
