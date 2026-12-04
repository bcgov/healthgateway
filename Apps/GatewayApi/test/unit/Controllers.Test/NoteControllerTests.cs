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
namespace HealthGateway.GatewayApiTests.Controllers.Test
{
    using System.Collections.Generic;
    using System.Threading;
    using System.Threading.Tasks;
    using DeepEqual.Syntax;
    using HealthGateway.Common.Data.Constants;
    using HealthGateway.Common.Data.Models;
    using HealthGateway.GatewayApi.Controllers;
    using HealthGateway.GatewayApi.Models;
    using HealthGateway.GatewayApi.Services;
    using Microsoft.AspNetCore.Mvc;
    using Moq;
    using Xunit;

    /// <summary>
    /// NoteController's Unit Tests.
    /// </summary>
    public class NoteControllerTests
    {
        private const string Hdid = "mockedHdId";

        /// <summary>
        /// Creates a note only when its HDID matches the route HDID.
        /// </summary>
        /// <param name="noteHdid">The HDID in the request body.</param>
        /// <param name="isAuthorized">Whether the service should be called.</param>
        /// <returns>A <see cref="Task"/> representing the asynchronous unit test.</returns>
        [Theory]
        [InlineData(Hdid, true)]
        [InlineData("anotherHdId", false)]
        [InlineData("MOCKEDHDID", false)]
        [InlineData("", false)]
        public async Task ShouldCreateNote(string noteHdid, bool isAuthorized)
        {
            UserNote note = new()
            {
                HdId = noteHdid,
                CreatedBy = "originalCreatedBy",
                UpdatedBy = "originalUpdatedBy",
            };
            RequestResult<UserNote> expectedResult = new()
            {
                ResourcePayload = note,
                ResultStatus = ResultType.Success,
            };
            Mock<INoteService> noteServiceMock = new();
            noteServiceMock.Setup(s => s.CreateNoteAsync(note, CancellationToken.None)).ReturnsAsync(expectedResult);

            NoteController controller = new(noteServiceMock.Object);

            ActionResult<RequestResult<UserNote>> actualResult = await controller.CreateNote(Hdid, note, CancellationToken.None);

            if (isAuthorized)
            {
                actualResult.Value.ShouldDeepEqual(expectedResult);
                Assert.Equal(Hdid, note.CreatedBy);
                Assert.Equal(Hdid, note.UpdatedBy);
                noteServiceMock.Verify(s => s.CreateNoteAsync(note, CancellationToken.None), Times.Once);
            }
            else
            {
                Assert.IsType<ForbidResult>(actualResult.Result);
                Assert.Equal("originalCreatedBy", note.CreatedBy);
                Assert.Equal("originalUpdatedBy", note.UpdatedBy);
                noteServiceMock.Verify(s => s.CreateNoteAsync(It.IsAny<UserNote>(), It.IsAny<CancellationToken>()), Times.Never);
            }
        }

        /// <summary>
        /// Updates a note only when its HDID matches the route HDID.
        /// </summary>
        /// <param name="noteHdid">The HDID in the request body.</param>
        /// <param name="isAuthorized">Whether the service should be called.</param>
        /// <returns>A <see cref="Task"/> representing the asynchronous unit test.</returns>
        [Theory]
        [InlineData(Hdid, true)]
        [InlineData("anotherHdId", false)]
        [InlineData("MOCKEDHDID", false)]
        [InlineData("", false)]
        public async Task ShouldUpdateNote(string noteHdid, bool isAuthorized)
        {
            UserNote note = new()
            {
                HdId = noteHdid,
                UpdatedBy = "originalUpdatedBy",
            };
            RequestResult<UserNote> expectedResult = new()
            {
                ResourcePayload = note,
                ResultStatus = ResultType.Success,
            };
            Mock<INoteService> noteServiceMock = new();
            noteServiceMock.Setup(s => s.UpdateNoteAsync(note, CancellationToken.None)).ReturnsAsync(expectedResult);

            NoteController controller = new(noteServiceMock.Object);

            ActionResult<RequestResult<UserNote>> actualResult = await controller.UpdateNote(Hdid, note, CancellationToken.None);

            if (isAuthorized)
            {
                actualResult.Value.ShouldDeepEqual(expectedResult);
                Assert.Equal(Hdid, note.UpdatedBy);
                noteServiceMock.Verify(s => s.UpdateNoteAsync(note, CancellationToken.None), Times.Once);
            }
            else
            {
                Assert.IsType<ForbidResult>(actualResult.Result);
                Assert.Equal("originalUpdatedBy", note.UpdatedBy);
                noteServiceMock.Verify(s => s.UpdateNoteAsync(It.IsAny<UserNote>(), It.IsAny<CancellationToken>()), Times.Never);
            }
        }

        /// <summary>
        /// Deletes a note only when its HDID matches the route HDID.
        /// </summary>
        /// <param name="noteHdid">The HDID in the request body.</param>
        /// <param name="isAuthorized">Whether the service should be called.</param>
        /// <returns>A <see cref="Task"/> representing the asynchronous unit test.</returns>
        [Theory]
        [InlineData(Hdid, true)]
        [InlineData("anotherHdId", false)]
        [InlineData("MOCKEDHDID", false)]
        [InlineData("", false)]
        public async Task ShouldDeleteNote(string noteHdid, bool isAuthorized)
        {
            UserNote note = new()
            {
                HdId = noteHdid,
                UpdatedBy = Hdid,
            };
            RequestResult<UserNote> expectedResult = new()
            {
                ResourcePayload = note,
                ResultStatus = ResultType.Success,
            };
            Mock<INoteService> noteServiceMock = new();
            noteServiceMock.Setup(s => s.DeleteNoteAsync(note, CancellationToken.None)).ReturnsAsync(expectedResult);

            NoteController controller = new(noteServiceMock.Object);

            ActionResult<RequestResult<UserNote>> actualResult = await controller.DeleteNote(Hdid, note, CancellationToken.None);

            if (isAuthorized)
            {
                actualResult.Value.ShouldDeepEqual(expectedResult);
                noteServiceMock.Verify(s => s.DeleteNoteAsync(note, CancellationToken.None), Times.Once);
            }
            else
            {
                Assert.IsType<ForbidResult>(actualResult.Result);
                noteServiceMock.Verify(s => s.DeleteNoteAsync(It.IsAny<UserNote>(), It.IsAny<CancellationToken>()), Times.Never);
            }
        }

        /// <summary>
        /// GetAll Notes - Happy path scenario.
        /// </summary>
        /// <returns>A <see cref="Task"/> representing the asynchronous unit test.</returns>
        [Fact]
        public async Task ShouldGetAll()
        {
            List<UserNote> mockedNotes = [];
            for (int i = 0; i < 10; i++)
            {
                mockedNotes.Add(
                    new UserNote
                    {
                        Text = "note " + i,
                        HdId = Hdid,
                    });
            }

            RequestResult<IEnumerable<UserNote>> expectedResult = new()
            {
                ResultStatus = ResultType.Success,
                ResourcePayload = mockedNotes,
            };

            Mock<INoteService> noteServiceMock = new();
            noteServiceMock.Setup(s => s.GetNotesAsync(It.IsAny<string>(), 0, 500, It.IsAny<CancellationToken>())).ReturnsAsync(expectedResult);

            NoteController service = new(noteServiceMock.Object);

            RequestResult<IEnumerable<UserNote>> actualResult = await service.GetAll(Hdid, It.IsAny<CancellationToken>());

            Assert.NotNull(actualResult);
            Assert.Equal(ResultType.Success, actualResult.ResultStatus);
        }
    }
}
