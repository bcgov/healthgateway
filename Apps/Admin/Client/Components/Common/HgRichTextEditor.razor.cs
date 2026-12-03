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
namespace HealthGateway.Admin.Client.Components.Common
{
    using System;
    using System.Threading.Tasks;
    using Microsoft.AspNetCore.Components;
    using Microsoft.JSInterop;
    using MudBlazor;

    /// <summary>
    /// Backing logic for the HgRichTextEditor component, a Quill editor limited to bold, italic, underline and links.
    /// </summary>
    public partial class HgRichTextEditor : HgComponentBase, IAsyncDisposable
    {
        private const string ModulePath = "./Components/Common/HgRichTextEditor.razor.js";

        private IJSObjectReference? module;

        /// <summary>
        /// Initializes a new instance of the <see cref="HgRichTextEditor"/> class.
        /// </summary>
        public HgRichTextEditor()
        {
            this.HorizontalMarginSize = 3;
            this.VerticalMarginSize = 3;
            this.TopMargin = Breakpoint.Always;
        }

        /// <summary>
        /// Gets or sets the initial value for the input.
        /// </summary>
        [Parameter]
        public string InitialValue { get; set; } = string.Empty;

        /// <summary>
        /// Gets or sets the label for the input.
        /// </summary>
        [Parameter]
        public string Label { get; set; } = string.Empty;

        [Inject]
        private IJSRuntime JsRuntime { get; set; } = default!;

        private ElementReference EditorHost { get; set; }

        /// <summary>
        /// Gets the current content of the editor as HTML.
        /// </summary>
        /// <returns>The editor content as HTML.</returns>
        public async Task<string> GetHtmlAsync()
        {
            if (this.module == null)
            {
                return this.InitialValue;
            }

            return await this.module.InvokeAsync<string>("getHtml", this.EditorHost);
        }

        /// <inheritdoc/>
        public async ValueTask DisposeAsync()
        {
            if (this.module != null)
            {
                await this.module.InvokeVoidAsync("dispose", this.EditorHost);
                await this.module.DisposeAsync();
                this.module = null;
            }

            GC.SuppressFinalize(this);
        }

        /// <inheritdoc/>
        protected override async Task OnAfterRenderAsync(bool firstRender)
        {
            await base.OnAfterRenderAsync(firstRender);

            if (firstRender)
            {
                this.module = await this.JsRuntime.InvokeAsync<IJSObjectReference>("import", ModulePath);
                await this.module.InvokeVoidAsync("create", this.EditorHost, this.InitialValue);
            }
        }
    }
}
