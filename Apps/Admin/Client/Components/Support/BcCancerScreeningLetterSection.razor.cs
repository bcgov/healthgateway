// -------------------------------------------------------------------------
//  Copyright © 2019 Province of British Columbia
//
//  Licensed under the Apache License, Version 2.0 (the "License");
//  you may not use this file except in compliance with the License.
//  You may obtain a copy of the License at
//
//  http://www.apache.org/licenses/LICENSE-2.0
//
//  Unless required by applicable law or agreed to in writing, software
//  distributed under the License is distributed on an "AS IS" BASIS,
//  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
//  See the License for the specific language governing permissions and
//  limitations under the License.
// -------------------------------------------------------------------------
namespace HealthGateway.Admin.Client.Components.Support
{
    using System;
    using System.Threading.Tasks;
    using Fluxor;
    using Fluxor.Blazor.Web.Components;
    using HealthGateway.Admin.Client.Store;
    using HealthGateway.Admin.Client.Store.HealthData;
    using HealthGateway.Common.Data.Utils;
    using Microsoft.AspNetCore.Components;
    using MudBlazor;
    using MudBlazor.Services;

    /// <summary>
    /// Backing logic for the BC Cancer screening letters section.
    /// </summary>
    public partial class BcCancerScreeningLetterSection : FluxorComponent
    {
        private const string NoticeIdFormatError = "Notice ID should look like F103D650-5B69-3D0F-15F7-9DCD110A3456.";

        private string noticeId = string.Empty;

        /// <summary>
        /// Gets or sets the patient's personal health number.
        /// </summary>
        [Parameter]
        [EditorRequired]
        public string Phn { get; set; } = string.Empty;

        [Inject]
        private IDispatcher Dispatcher { get; set; } = default!;

        [Inject]
        private IActionSubscriber ActionSubscriber { get; set; } = default!;

        [Inject]
        private IState<HealthDataState> HealthDataState { get; set; } = default!;

        [Inject]
        private ISnackbar Snackbar { get; set; } = default!;

        [Inject]
        private IKeyInterceptorService KeyInterceptorService { get; set; } = default!;

        private MudForm Form { get; set; } = default!;

        private MudMessageBox RemoveConfirmation { get; set; } = default!;

        /// <summary>
        /// Gets or sets the notice ID that was last found, in the standard hyphenated, uppercase form.
        /// Removal acts on this value, not on whatever is currently typed in the field.
        /// </summary>
        private string FoundNoticeId { get; set; } = string.Empty;

        /// <summary>
        /// Gets or sets the ID of the lookup this component last started. Completions with any other ID are stale.
        /// </summary>
        private Guid LookupRequestId { get; set; }

        /// <summary>
        /// Gets or sets the ID of the removal this component last started. Completions with any other ID are stale.
        /// </summary>
        private Guid RemoveRequestId { get; set; }

        private string NoticeId
        {
            get => this.noticeId;
            set => this.noticeId = value?.ToUpperInvariant() ?? string.Empty;
        }

        private bool LookupIsLoading => this.HealthDataState.Value.LookupBcCancerScreeningLetter.IsLoading;

        private bool RemoveIsLoading => this.HealthDataState.Value.RemoveBcCancerScreeningLetter.IsLoading;

        private bool LetterFound => this.HealthDataState.Value.LookupBcCancerScreeningLetter.Result is true;

        private string? ResultText
        {
            get
            {
                BaseRequestState<bool?> lookup = this.HealthDataState.Value.LookupBcCancerScreeningLetter;
                if (lookup.IsLoading || lookup.HasError)
                {
                    return null;
                }

                return lookup.Result switch
                {
                    true => "Letter found",
                    false => "No letter found",
                    null => "Result will appear here",
                };
            }
        }

        /// <inheritdoc/>
        protected override void OnInitialized()
        {
            base.OnInitialized();
            this.ActionSubscriber.SubscribeToAction<HealthDataActions.LookupBcCancerScreeningLetterFailureAction>(this, this.DisplayLookupFailed);
            this.ActionSubscriber.SubscribeToAction<HealthDataActions.RemoveBcCancerScreeningLetterSuccessAction>(this, this.HandleRemoveSuccessful);
            this.ActionSubscriber.SubscribeToAction<HealthDataActions.RemoveBcCancerScreeningLetterFailureAction>(this, this.DisplayRemoveFailed);
        }

        /// <inheritdoc/>
        protected override async Task OnAfterRenderAsync(bool firstRender)
        {
            if (firstRender)
            {
                await this.KeyInterceptorService.SubscribeAsync(
                    "bc-cancer-letter-controls",
                    new("bc-cancer-letter-input", new KeyOptions("Enter", true)),
                    _ => this.FindAsync());
            }

            await base.OnAfterRenderAsync(firstRender);
        }

        /// <inheritdoc/>
        protected override async ValueTask DisposeAsyncCore(bool disposing)
        {
            if (disposing)
            {
                await this.KeyInterceptorService.UnsubscribeAsync("bc-cancer-letter-controls");
            }

            await base.DisposeAsyncCore(disposing);
        }

        private static bool TryParseNoticeId(string value, out Guid guid)
        {
            return Guid.TryParseExact(value, "D", out guid) || Guid.TryParseExact(value, "N", out guid);
        }

        private static string? ValidateNoticeId(string value)
        {
            if (string.IsNullOrWhiteSpace(value))
            {
                return "Enter a Notice ID.";
            }

            return TryParseNoticeId(value, out _) ? null : NoticeIdFormatError;
        }

        private async Task FindAsync()
        {
            if (this.LookupIsLoading || this.RemoveIsLoading)
            {
                return;
            }

            await this.Form.Validate();
            if (this.Form.IsValid && TryParseNoticeId(this.NoticeId, out Guid guid))
            {
                this.FoundNoticeId = guid.ToString("D").ToUpperInvariant();
                this.Lookup();
            }
        }

        private void Lookup()
        {
            this.LookupRequestId = Guid.NewGuid();
            this.Dispatcher.Dispatch(
                new HealthDataActions.LookupBcCancerScreeningLetterAction
                {
                    Phn = StringManipulator.StripWhitespace(this.Phn),
                    NoticeId = this.FoundNoticeId,
                    RequestId = this.LookupRequestId,
                });
        }

        private async Task RemoveAsync()
        {
            bool? remove = await this.RemoveConfirmation.ShowAsync();
            if (remove is true)
            {
                this.RemoveRequestId = Guid.NewGuid();
                this.Dispatcher.Dispatch(
                    new HealthDataActions.RemoveBcCancerScreeningLetterAction
                    {
                        Phn = StringManipulator.StripWhitespace(this.Phn),
                        NoticeId = this.FoundNoticeId,
                        RequestId = this.RemoveRequestId,
                    });
            }
        }

        private void DisplayLookupFailed(HealthDataActions.LookupBcCancerScreeningLetterFailureAction action)
        {
            if (action.RequestId == this.LookupRequestId)
            {
                this.Snackbar.Add("Unable to find the BC Cancer screening letter. Please try again later.", Severity.Error);
            }
        }

        private void HandleRemoveSuccessful(HealthDataActions.RemoveBcCancerScreeningLetterSuccessAction action)
        {
            if (action.RequestId == this.RemoveRequestId)
            {
                this.Snackbar.Add("BC Cancer screening letter removed.", Severity.Success);
                this.Lookup();
            }
        }

        private void DisplayRemoveFailed(HealthDataActions.RemoveBcCancerScreeningLetterFailureAction action)
        {
            if (action.RequestId == this.RemoveRequestId)
            {
                this.Snackbar.Add("Unable to remove the BC Cancer screening letter. Please try again later.", Severity.Error);
            }
        }
    }
}
