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
namespace HealthGateway.Admin.Client.Api;

using System.Collections.Generic;
using System.Threading.Tasks;
using HealthGateway.Admin.Common.Constants;
using HealthGateway.Admin.Common.Models;
using HealthGateway.Common.Data.Constants;
using Refit;

/// <summary>
/// APIs to fetch support-related data from the server.
/// </summary>
public interface ISupportApi
{
    /// <summary>
    /// Retrieves the collection of patients that match the query.
    /// </summary>
    /// <param name="queryType">The type of query to perform.</param>
    /// <param name="queryString">The value to query on.</param>
    /// <returns>The collection of patient support results that match the query.</returns>
    [Get("/Users?queryType={queryType}&queryString={queryString}")]
    Task<IList<PatientSupportResult>> GetPatientsAsync(PatientQueryType queryType, string queryString);

    /// <summary>
    /// Gets the patient support details model from the server.
    /// </summary>
    /// <param name="queryType">The type of query to be performed when searching for patient support details.</param>
    /// <param name="queryString">The string value associated with the query type when searching for patient support details.</param>
    /// <param name="includeApiRegistration">Indicates whether the response should include Api Registration status.</param>
    /// <param name="includeImagingRefresh">Indicates whether the response should include imaging refresh data.</param>
    /// <param name="includeLabsRefresh">Indicates whether the response should include labs refresh data.</param>
    /// <returns>The patient support details object.</returns>
    [Get(
        "/PatientSupportDetails?queryType={queryType}&queryString={queryString}&includeApiRegistration={includeApiRegistration}&includeImagingRefresh={includeImagingRefresh}&includeLabsRefresh={includeLabsRefresh}")]
    Task<PatientSupportDetails> GetPatientSupportDetailsAsync(
        ClientRegistryType queryType,
        string queryString,
        bool includeApiRegistration,
        bool includeImagingRefresh,
        bool includeLabsRefresh);

    /// <summary>
    /// Creates, updates, or deletes block access configuration for the passed HDID.
    /// </summary>
    /// <param name="hdid">HDID of the patient to restrict access.</param>
    /// <param name="request">The request containing all datasources to block for the patient.</param>
    /// <returns>A <see cref="Task"/> representing the asynchronous operation.</returns>
    [Put("/{hdid}/BlockAccess")]
    Task BlockAccessAsync(string hdid, BlockAccessRequest request);

    /// <summary>
    /// Schedules an overnight check and repair of health data for a specified personal health number (PHN) and system source.
    /// </summary>
    /// <param name="request">The request containing the PHN and source system.</param>
    /// <returns>A <see cref="Task"/> representing the asynchronous operation.</returns>
    [Post("/Patient/ScheduleHealthDataRefresh")]
    Task ScheduleHealthDataRefreshAsync(HealthDataStatusRequest request);

    /// <summary>
    /// Looks up whether a BC Cancer screening letter exists for a specified personal health number (PHN) and notice ID.
    /// </summary>
    /// <param name="request">The request containing the PHN and the notice ID of the letter.</param>
    /// <returns><c>true</c> if the letter exists; otherwise, <c>false</c>.</returns>
    [Post("/Patient/BcCancerScreeningLetter/Lookup")]
    Task<bool> LookupBcCancerScreeningLetterAsync(BcCancerScreeningLetterRequest request);

    /// <summary>
    /// Removes the BC Cancer screening letter for a specified personal health number (PHN) and notice ID.
    /// </summary>
    /// <param name="request">The request containing the PHN and the notice ID of the letter.</param>
    /// <returns>A <see cref="Task"/> representing the asynchronous operation.</returns>
    [Post("/Patient/BcCancerScreeningLetter/Remove")]
    Task RemoveBcCancerScreeningLetterAsync(BcCancerScreeningLetterRequest request);
}
