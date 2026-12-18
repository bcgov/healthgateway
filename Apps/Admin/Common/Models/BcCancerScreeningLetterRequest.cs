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
namespace HealthGateway.Admin.Common.Models
{
    using System.Text.Json.Serialization;

    /// <summary>
    /// Represents a request to look up or remove a BC Cancer screening letter for a personal health number (PHN).
    /// </summary>
    public record BcCancerScreeningLetterRequest
    {
        /// <summary>
        /// Gets the personal health number (PHN) of the patient the letter belongs to.
        /// </summary>
        [JsonPropertyName("phn")]
        public required string Phn { get; init; }

        /// <summary>
        /// Gets the notice ID of the BC Cancer screening letter.
        /// </summary>
        [JsonPropertyName("noticeId")]
        public required string NoticeId { get; init; }
    }
}
