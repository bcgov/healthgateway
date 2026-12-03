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
namespace HealthGateway.Admin.Client.Utils
{
    using System.Threading.Tasks;
    using Microsoft.JSInterop;

    /// <summary>
    /// Utilities for interacting with the browser's local storage.
    /// </summary>
    public static class LocalStorageUtility
    {
        /// <summary>
        /// Local storage key for the dark mode preference.
        /// </summary>
        public const string DarkModeKey = "DarkMode";

        /// <summary>
        /// Gets the stored dark mode preference.
        /// </summary>
        /// <param name="jsRuntime">The javascript runtime used for local storage.</param>
        /// <returns>The stored preference, or null when none is stored or the stored value is not a boolean.</returns>
        public static async Task<bool?> GetDarkModeAsync(IJSRuntime jsRuntime)
        {
            // Values written by Blazored.LocalStorage were JSON serialized, so a stored boolean is "true" or "false".
            string? value = await jsRuntime.InvokeAsync<string?>("localStorage.getItem", DarkModeKey);
            return bool.TryParse(value, out bool darkMode) ? darkMode : null;
        }

        /// <summary>
        /// Stores the dark mode preference.
        /// </summary>
        /// <param name="jsRuntime">The javascript runtime used for local storage.</param>
        /// <param name="darkMode">Whether dark mode is enabled.</param>
        /// <returns>A <see cref="Task"/> representing the result of the asynchronous operation.</returns>
        public static async Task SetDarkModeAsync(IJSRuntime jsRuntime, bool darkMode)
        {
            await jsRuntime.InvokeVoidAsync("localStorage.setItem", DarkModeKey, darkMode ? "true" : "false");
        }
    }
}
