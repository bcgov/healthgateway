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
namespace HealthGateway.Admin.Client.Components.Details
{
    using System;
    using HealthGateway.Common.Data.Utils;
    using Microsoft.AspNetCore.Components;

    /// <summary>
    /// Backing logic for a section showing when a source system last had new data and a button to schedule an overnight check and repair.
    /// </summary>
    public partial class DataSourceSection : ComponentBase
    {
        /// <summary>
        /// Gets or sets the section title.
        /// </summary>
        [Parameter]
        [EditorRequired]
        public string Title { get; set; } = string.Empty;

        /// <summary>
        /// Gets or sets the full name of the source system.
        /// </summary>
        [Parameter]
        [EditorRequired]
        public string Source { get; set; } = string.Empty;

        /// <summary>
        /// Gets or sets the acronym of the source system.
        /// </summary>
        [Parameter]
        [EditorRequired]
        public string Acronym { get; set; } = string.Empty;

        /// <summary>
        /// Gets or sets the date new data was last received from the source system.
        /// </summary>
        [Parameter]
        public DateOnly? LastNewData { get; set; }

        /// <summary>
        /// Gets or sets a value indicating whether the patient details are still loading.
        /// </summary>
        [Parameter]
        public bool IsLoading { get; set; }

        /// <summary>
        /// Gets or sets a value indicating whether the schedule button shows its loading state.
        /// </summary>
        [Parameter]
        public bool ButtonLoading { get; set; }

        /// <summary>
        /// Gets or sets a value indicating whether the schedule button is disabled.
        /// </summary>
        [Parameter]
        public bool ButtonDisabled { get; set; }

        /// <summary>
        /// Gets or sets the callback invoked when the schedule button is clicked.
        /// </summary>
        [Parameter]
        public EventCallback OnSchedule { get; set; }

        /// <summary>
        /// Gets or sets the prefix of the data-testid values, for example "labs" or "imaging".
        /// </summary>
        [Parameter]
        [EditorRequired]
        public string TestIdPrefix { get; set; } = string.Empty;

        private string LastNewDataText
        {
            get
            {
                if (this.LastNewData != null)
                {
                    return DateFormatter.ToShortDate(this.LastNewData.Value);
                }

                return this.IsLoading ? string.Empty : "Not available";
            }
        }
    }
}
