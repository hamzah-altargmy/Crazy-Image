namespace CrazyImage;

// All transitions run on the UI context. File writers only pause at an atomic boundary.
sealed class JobControl : IDisposable
{
    private readonly CancellationTokenSource cancellation = new();
    private TaskCompletionSource? resume;
    public CancellationToken Token => cancellation.Token;
    public bool PauseRequested => resume != null;

    public void Pause() => resume ??= new(TaskCreationOptions.RunContinuationsAsynchronously);
    public void Resume()
    {
        var pending = resume;
        resume = null;
        pending?.TrySetResult();
    }
    public void Cancel()
    {
        cancellation.Cancel();
        Resume();
    }
    public async Task Checkpoint(Action paused)
    {
        Token.ThrowIfCancellationRequested();
        while (resume != null)
        {
            var pending = resume;
            paused();
            await pending.Task;
            Token.ThrowIfCancellationRequested();
        }
    }
    public void Dispose() => cancellation.Dispose();
}
