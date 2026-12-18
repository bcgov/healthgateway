//-------------------------------------------------------------------------
// Copyright © 2019 Province of British Columbia
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
//-------------------------------------------------------------------------
namespace HealthGateway.Admin.Client.Store.HealthData
{
    using Fluxor;
    using HealthGateway.Admin.Common.Models;

    /// <summary>
    /// The state for the feature.
    /// State should be decorated with [FeatureState] for automatic discovery when services.AddFluxor is called.
    /// </summary>
    [FeatureState]
    public record HealthDataState
    {
        /// <summary>
        /// Gets the request state for refresh imaging cache requests.
        /// </summary>
        public BaseRequestState RefreshImagingCache { get; init; } = new();

        /// <summary>
        /// Gets the request state for refresh labs cache requests.
        /// </summary>
        public BaseRequestState RefreshLabsCache { get; init; } = new();

        /// <summary>
        /// Gets the request state for BC Cancer screening letter lookup requests.
        /// The result is true when the letter was found.
        /// </summary>
        public BaseRequestState<bool?> LookupBcCancerScreeningLetter { get; init; } = new();

        /// <summary>
        /// Gets the BC Cancer screening letter lookup that is current, or null if there is none.
        /// Completions for any other lookup are stale and are ignored.
        /// </summary>
        public BcCancerScreeningLetterRequest? CurrentLookupBcCancerScreeningLetterRequest { get; init; }

        /// <summary>
        /// Gets the request state for BC Cancer screening letter removal requests.
        /// </summary>
        public BaseRequestState RemoveBcCancerScreeningLetter { get; init; } = new();

        /// <summary>
        /// Gets the BC Cancer screening letter removal that is current, or null if there is none.
        /// Completions for any other removal are stale and are ignored.
        /// </summary>
        public BcCancerScreeningLetterRequest? CurrentRemoveBcCancerScreeningLetterRequest { get; init; }
    }
}
